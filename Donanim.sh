#!/bin/sh
# Run with "sh Donanim.sh". Writes a single private snapshot beside this file.
set -eu
PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin
LC_ALL=C
export PATH LC_ALL
umask 077
cd -P "$(dirname "$0")"
shared=false
gpu='GPU'
vt=0
vf=0
case "$(uname -s)" in
  Linux)
    cpu="Linux $(uname -m)"
    rt=$(awk '/^MemTotal:/ {print $2;exit}' /proc/meminfo)
    rf=$(awk '/^MemAvailable:/ {print $2;exit}' /proc/meminfo)
    for tool in /usr/bin/nvidia-smi /usr/lib/wsl/lib/nvidia-smi; do
      if [ -x "$tool" ]; then
        pair=$("$tool" --query-gpu=memory.total,memory.free --format=csv,noheader,nounits 2>/dev/null | awk -F, 'NR==1 && $1 ~ /^[0-9]+$/ && $2 ~ /^ *[0-9]+$/ {printf "%d %d",$1,$2}')
        if [ -n "$pair" ]; then
          vt=$(printf '%s\n' "$pair" | awk '{print $1}')
          vf=$(printf '%s\n' "$pair" | awk '{print $2}')
          gpu=NVIDIA
          break
        fi
      fi
    done
    ;;
  Darwin)
    cpu="macOS $(uname -m)"
    rt=$(sysctl -n hw.memsize | awk '{printf "%.0f",$1/1024}')
    # Conservative estimate. Free and inactive pages may not all be reclaimable.
    rf=$(vm_stat | awk '/page size of/ {for(i=1;i<NF;i++) if($i=="of") p=$(i+1)}
      /^Pages free:/ {a=$3+0;seen=1}
      /^Pages inactive:/ {b=$3+0}
      END{if(seen && p>0)printf "%.0f",(a+b)*p/1024}')
    if [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = 1 ]; then
      shared=true
      gpu="Apple Silicon"
    fi
    printf '%s\n' 'Estimated available memory. Check Activity Monitor before applying.'
    ;;
  *) echo 'Unsupported platform. Use manual entry.' >&2; exit 1 ;;
esac
snapshot=$(awk -v rt="$rt" -v rf="$rf" -v vt="$vt" -v vf="$vf" -v cpu="$cpu" -v gpu="$gpu" -v shared="$shared" 'BEGIN{
  if(rt !~ /^[0-9]+$/ || rf !~ /^[0-9]+$/ || rt<1048576 || rf+0>rt+0 || vf+0>vt+0 || cpu !~ /^[a-zA-Z0-9_ -]+$/)exit 1
  rt/=1048576;rf/=1048576;vt/=1024;vf/=1024
  if(shared=="true"){vt=rt;vf=.75*rt}
  printf "{\"cpu\":\"%s\",\"gpu\":\"%s\",\"rt\":%.6f,\"rf\":%.6f,\"vt\":%.6f,\"vf\":%.6f,\"shared\":%s}",cpu,gpu,rt,rf,vt,vf,shared
}')
tools=''
for tool in ollama lms llama-cli llama-bench docker mlx_lm.generate vllm; do
    if command -v "$tool" >/dev/null 2>&1; then
        tools="${tools}${tools:+,}\"$tool\""
    fi
done
os=Linux
if [ "$(uname -s)" = Darwin ]; then os=macOS; fi
snapshot=$(printf '%s,"tools":[%s],"os":"%s"}' "${snapshot%\}}" "$tools" "$os")
set -C
file="Donanim-$(date +%Y%m%d-%H%M%S)-$$.json"
printf '%s\n' "$snapshot" > "$file"
printf 'Model Atlası > Edit hardware > Import snapshot: %s\n' "$file"
if [ "${1:-}" = "--open" ] || [ "${1:-}" = "--test" ]; then
    test -f Model-Atlasi.html
    token=$(printf %s "$snapshot" | base64 | tr -d '\n\r')
    path=$(pwd -P | sed 's/%/%25/g;s/ /%20/g;s/#/%23/g;s/?/%3F/g')
    uri="file://$path/Model-Atlasi.html#device=$token"
    if [ "$1" = "--test" ]; then echo 'URL prepared'; elif [ "$os" = macOS ]; then open "$uri"; else xdg-open "$uri"; fi
fi

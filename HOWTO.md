# How to use ModelAtlas

[Project home](https://huntandharden.github.io/modelatlas/) · [Open the planner](https://huntandharden.github.io/modelatlas/Model-Atlasi.html) · [Türkçe](HOWTO.tr.md)

## Start with the least access you need

| Goal | What to do |
| --- | --- |
| Explore without giving hardware details | Choose **Try the sample system**. All values are illustrative. |
| Use your own numbers | Choose **Enter memory values**. Enter total and available RAM, and total and free dedicated VRAM in GiB. Use zero for both VRAM fields on a CPU-only system. |
| Refresh memory automatically | Extract the [offline package](https://github.com/huntandharden/modelatlas/raw/refs/heads/main/Model-Atlasi.zip) to a writable local folder. Review the launchers before running them. |
| Reopen a scenario | Choose **Open a saved profile**, then import your exported JSON. |

### Local launchers

- **Windows** — Double-click `Baslat.cmd`. To generate a snapshot without opening the planner, use `Donanim.cmd`.
- **macOS and Linux** — In a terminal in the extracted folder, run `sh Baslat.sh`. Use `sh Donanim.sh` for the snapshot alone.

The launcher writes a new `Donanim-….json` and passes a copy to the local HTML in a URL fragment. The app clears the fragment, but browser history may retain it. The file can include device names, memory amounts and detected tool names. If launching fails, open `Model-Atlasi.html` and import the snapshot. If scripts are restricted, enter memory manually.

The helpers look for the first NVIDIA card on Windows and Linux. Check AMD, Intel, and unrecognized GPUs manually. WSL reports its own environment. On Apple Silicon, choose unified memory and count it once. The default Metal cap is an editable 75% estimate.

## Read a result

Open **Can I run it?** and choose the model, quantization and context. Count both your prompt and the response in the context. **Adjust** lets you change the session count and KV cache.

| Result | Interpretation |
| --- | --- |
| Full GPU | Estimated load fits available GPU memory. |
| Hybrid | Part of the model needs system memory. Check that the runtime supports layer offload. |
| CPU | The estimate fits system memory. Speed depends on hardware and runtime. |
| No fit | Check context, memory and whether the catalog has the chosen file. |

ModelAtlas adds the GGUF file sizes, an estimated KV cache per session and 1 GiB of workspace per device. It reserves 2 GiB in host memory. The hybrid calculation approximates equally sized layers. **Calculation and sources** shows the metadata for each catalog entry.

## Plan a change

1. Shorten the context, try fewer sessions or choose a smaller quantization before pricing hardware.
2. In **Hardware advisor**, enter a budget, other component costs and your own GPU quotes. Keep spare VRAM for other applications. Check power, case, drivers and runtime support independently.
3. In **What If Lab**, compare the current setup with A and B. On unified memory, added capacity models a different device with the same Metal cap percentage.
4. Enter real free space in **NVMe planner**. The initial 256 GiB is a sample value. The full GGUF needs space on disk. Memory mapping can cause repeated reads and may fail to load. No disk is allocated.
5. Use **Setup guide** for a command preview. It needs one session, sufficient memory and enough modeled disk space. Review the filename, runtime, supported cache type and GPU layers before using it.
6. Open **Reports** to export JSON or CSV. For PDF choose **Print / PDF** and save from your browser.

## Inspect a file or measure speed

**My model** reads a supported standalone GGUF v2/v3 header within the first 128 MiB. For a single Safetensors file, select the file and then its matching `config.json`. Split or unusual architectures may need manual input. The local estimate is separate from the catalog report.

**Benchmarks** accepts a final Ollama generate JSON object or a llama-bench JSON array with generation results, up to 2 MiB. Match the model, quantization, context, cache and device before linking. The browser file-read test measures throughput and can be affected by caching.

Optional helpers require Python 3.9+ and the files from the same extracted package. Substitute `python3` if needed.

```sh
python dogrula.py "model.gguf"
python benchmark.py --help
```

The first helper compares hashes with the embedded catalog. The second requires your trusted local llama-bench executable and all matching GGUF parts. It displays the command and waits for `RUN` before starting the engine. It writes a local JSON result.

## Verify the package

Run these commands from the extracted **Model-Atlasi.zip** directory. Do not confuse the signed package with GitHub's automatically generated source archive.

```sh
openssl dgst -sha256 -verify ModelAtlas-public.pem -signature SHA256.sig SHA256.txt
```

Then check the files with `sha256sum -c SHA256.txt` on Linux or `shasum -a 256 -c SHA256.txt` on macOS. In PowerShell use the following.

```powershell
Get-Content -LiteralPath .\SHA256.txt | ForEach-Object {
    $expected, $file = $_ -split '  ', 2
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $expected) {
        throw "Mismatch in $file"
    }
}
```

The public key's SHA-256 fingerprint in SPKI DER format is `1a152142f180aacf3508d5d66fc8200155ac12ec2918b1fc329682531187f717`. Compare against a separately trusted copy. A signature authenticates the files relative to that key. The project key has no third-party identity certification. The manifest covers the nine runtime and guide files listed in it.

## Keep profiles private

Persistent storage is off by default. Enable it in **Settings** for up to 20 profiles. Export before moving the HTML or switching browsers. Clearing local data leaves downloaded files on disk. Remove hardware details before sharing a report or filing a public issue.

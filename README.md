# ModelAtlas

**Which local language models will fit on your computer?** Check a model before downloading it, compare GPUs, or see how much memory you can save by shortening the context. ModelAtlas runs in a browser on Windows, macOS and Linux.

[**Open ModelAtlas**](https://huntandharden.github.io/modelatlas/) · [**Download the offline ZIP**](https://github.com/huntandharden/modelatlas/raw/refs/heads/main/Model-Atlasi.zip) · [How to use it](HOWTO.md) · [Türkçe](README.tr.md)

![ModelAtlas showing memory estimates for a sample system with 16 GiB of VRAM](assets/overview.png)

## Try it in a minute

1. Open the [planner](https://huntandharden.github.io/modelatlas/Model-Atlasi.html) and choose **Try the sample system**. To work offline, extract the ZIP and open `Model-Atlasi.html` instead.
2. Select **Can I run it?** and choose **Qwen3-14B**, **Q4_K_M** and **8,192 tokens**. With one session and FP16 cache, the estimate is **10.63 GiB**. It fits in the sample GPU's 13.25 GiB of free memory.
3. Switch to **Qwen3-32B**. Compare the hybrid result with a larger GPU in **Hardware advisor**. Enter actual prices and choose the spare VRAM you want to keep.
4. Select **Edit hardware** to use your own numbers. The first screen opens in English. Choose **Türkçe** in the header to switch languages.

## What you can check

| Question | Where to look |
| --- | --- |
| What can I run today? | **Find a model** filters 61 models and 239 GGUF variants by task, context and memory placement. |
| Should I upgrade my GPU? | **Hardware advisor** compares 36 GPU profiles, custom prices and VRAM headroom. |
| Will a smaller cache help? | **Memory optimizer** compares cache formats and 1–16 concurrent sessions. |
| What changes if I add RAM or disk space? | **What If Lab** compares two alternatives with your current configuration. **NVMe planner** estimates disk pressure. |
| Is my own model supported? | **My model** reads compatible single-file GGUF metadata, or a Safetensors file size with a matching configuration. |
| How fast will it run? | **Benchmarks** imports Ollama or llama-bench results. **Reports** exports the active scenario to JSON, CSV or print/PDF. |

Use **All tools** to reach every view. The [usage guide](HOWTO.md) covers hardware snapshots, model checks, assumptions, and troubleshooting.

![A dark-mode view of the GGUF catalog, memory breakdown and quantization options](assets/models.png)

## Privacy and limitations

- You can inspect the [self-contained HTML source](Model-Atlasi.html). It includes the catalog, styles and calculations. The planner does not upload selected files, run inference, or download weights.
- The hosted page requires a request to GitHub Pages. For fully offline use, open the downloaded HTML locally. No account, package manager or local server is needed.
- Optional launchers write a hardware snapshot next to the app. Profile persistence requires opt-in. Check snapshots, reports and saved profiles before sharing them.
- Memory fit is an estimate. Runtime support, performance and model quality need separate checks. Disk-backed weights may be extremely slow. No swap settings are changed.
- The package includes a signed [checksum list](SHA256.txt). See [verification steps](HOWTO.md#verify-the-package). The signing key belongs to this project and has no independent publisher certification.

## Version 1.0

The bundled catalog is a snapshot. **Calculation and sources** shows the model configuration and GGUF revision behind an estimate. The repository contains no model weights. Review each model's license at its source before use.

The browser flows were tested in Edge on Windows, with helper checks on Windows and Ubuntu under WSL. Apple Silicon was simulated. Physical Mac support and real inference performance still need independent validation.

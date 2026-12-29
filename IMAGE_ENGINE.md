# Cloudflare FLUX image engine

This is the first replaceable still-image provider for AI-Insta. It generates one still per scene prompt and stores the result under `assets/scenes/`. It does not yet replace the existing procedural shot renderer or call NiftyVid/Wan; it supplies source stills for the next image-to-video stage.

## Provider

- Provider: Cloudflare Workers AI
- Model: `@cf/black-forest-labs/flux-1-schnell`
- API: `POST /accounts/{account_id}/ai/run/@cf/black-forest-labs/flux-1-schnell`
- Input: `prompt`, optional `steps` (default 4, maximum 8)
- Output: base64 JPEG in `result.image`

FLUX.1 Schnell's Workers AI endpoint does not accept width/height; compose prompts for a square source with the important subject centered and safe space around it. A later crop/compose step should create the 9:16 frame. Do not claim native portrait output from this model.

## Free-tier / billing safety

Cloudflare currently documents 10,000 Workers AI Neurons/day on the Free plan. Usage beyond the daily allocation requires the Workers Paid plan; some models have separate paid-plan restrictions. Keep the account on Free and do not enable Paid billing for this experiment. The model's neuron cost varies by output tile and inference steps; check the live pricing page before batch generation. Requests fail when free limits are exhausted.

- Pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Model/API docs: https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/

## Setup (Windows Git Bash)

1. Create/sign in to a Cloudflare account: https://dash.cloudflare.com/
2. Find the account ID in the dashboard.
3. Create an API token scoped to the account's **Workers AI Read** permission (least privilege for the `/accounts/{account_id}/ai/*` endpoint). Do not grant Workers Scripts, Workers Edit, or Billing permissions. Do not use a Global API Key.
4. In Git Bash, set credentials for the current terminal only:

   ```bash
   export CLOUDFLARE_ACCOUNT_ID="your-account-id"
   export CLOUDFLARE_API_TOKEN="your-token"
   ```

5. Generate one image:

   ```bash
   python scripts/generate_images.py --prompt "Photorealistic cinematic still of a rain-soaked Himalayan forest cabin at blue hour, warm practical light glowing through the windows, wet pine branches, atmospheric mist, physically plausible lighting, 35mm film still, highly detailed, no text, no watermark. Square composition, keep the cabin centered with generous safe space around it." --name cabin-test
   ```

6. Generate up to three scene images from JSON:

   ```bash
   python scripts/generate_images.py --input scenes.json --max-images 3
   ```

Input format:

```json
{
  "scenes": [
    {
      "id": "cabin-establishing",
      "visual_prompt": "Photorealistic cinematic still ... square composition, subject centered ..."
    },
    {
      "id": "footsteps",
      "visual_prompt": "Photorealistic close-up ... square composition ..."
    }
  ]
}
```

## Safety / operational behavior

- Credentials are read only from environment variables; never put them in prompts, JSON, source files, or Git.
- Default hard cap is 3 images per run; maximum allowed is 10.
- Existing images are not overwritten.
- HTTP errors, timeouts, and quota errors are reported; there is no silent paid fallback.
- This script uses only the Python standard library.


## Run in GitHub Actions (laptop can stay off)

A manual workflow is included at `.github/workflows/generate-scene-images.yml`.

1. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
2. Add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as repository secrets. Never paste the token into chat or commit it.
3. Open **Actions → Generate FLUX scene images → Run workflow**.
4. Download the `flux-scene-images` artifact from the completed run. The artifact is retained for 7 days.

This workflow generates only the three sample scenes in `examples/flux-scenes-test.json`. It does not run automatically and does not enable Cloudflare paid billing. If the daily free allocation is exhausted, the job fails instead of switching to paid usage.

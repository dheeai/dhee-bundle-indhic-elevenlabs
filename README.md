# Indhic ElevenLabs Bundle

Creates single-speaker Hindi, Malayalam, Telugu, and Kannada dubbed/captioned MP4s from one authorized local source video using the direct ElevenLabs Text-to-Speech API.

Pipeline:

`source.mp4 -> Whisper transcript/timings -> Indic translations -> ElevenLabs TTS segments -> per-language timed dub mux -> Whisper captions`

The transcript step groups adjacent same-speaker ASR fragments into 2-segment timed phrases, capped at 8 seconds. Translation processes one grouped phrase at a time across all target languages so the routed LLM returns valid structured JSON more reliably. TTS remains one audio file per timed grouped phrase so the muxer can keep the dub aligned.
The ElevenLabs output format is `mp3_44100_128`, which works on free/API accounts; 192 kbps requires a paid Creator tier. Professional/library voices such as `o6qTxWUeRyzRYZyUNDVJ` require a paid plan for API generation.

Fixed final outputs:

- `assets/videos/final/hi_captioned.mp4`
- `assets/videos/final/ml_captioned.mp4`
- `assets/videos/final/te_captioned.mp4`
- `assets/videos/final/kn_captioned.mp4`

Inputs:

- `inputs/source.mp4`: authorized local source video.
- `elevenlabs_voice`: project field, default `cgSgspJ2msm6clMCkdW9` (Jessica premade, free API compatible).

Required runtime pieces:

- `@dhee_ai/runner-video-localization` `>=0.5.1`
- `@dhee_ai/runner-elevenlabs-tts`
- `@dhee_ai/runner-captions`
- `ffmpeg` and `ffprobe`
- `ELEVENLABS_API_KEY` or `XI_API_KEY` in the process environment
- Python with `faster_whisper` for captions

This bundle is intentionally capped at one speaker (`maxSpeakers: 1`). Multi-speaker dubbing should use a separate speaker-diarized bundle so each speaker gets stable per-speaker voices.

This bundle does not modify `dhee-bundle-indic-video-localizer`; it is a separate package and bundle id.

Run contract tests:

```sh
npm test
```

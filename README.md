# Indhic ElevenLabs Bundle

Creates one single-speaker Hindi dubbed/captioned MP4 from one authorized local source video using the direct ElevenLabs Text-to-Speech API.

Pipeline:

`source.mp4 -> Whisper transcript/timings -> Hindi translation -> ElevenLabs Hindi TTS segments -> timed dub mux -> Whisper captions`

The transcript step groups adjacent same-speaker ASR fragments into 2-segment timed phrases, capped at 8 seconds. Translation then processes 4 grouped phrases at a time for better context. TTS remains one audio file per timed grouped phrase so the muxer can keep the dub aligned.
The ElevenLabs output format is `mp3_44100_128`, which works on free/API accounts; 192 kbps requires a paid Creator tier. Professional/library voices such as `o6qTxWUeRyzRYZyUNDVJ` require a paid plan for API generation.

Fixed final output:

- `assets/videos/final/hindi_dubbed_captioned.mp4`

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

This bundle is intentionally capped at one speaker (`maxSpeakers: 1`). Multi-speaker dubbing should use a separate speaker-diarized bundle so each speaker gets a stable Hindi voice.

This bundle does not modify `dhee-bundle-indic-video-localizer`; it is a separate package and bundle id.

Run contract tests:

```sh
npm test
```

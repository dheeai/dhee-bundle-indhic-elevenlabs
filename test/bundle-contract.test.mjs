import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const bundle = JSON.parse(await readFile(new URL('../bundle.json', import.meta.url), 'utf8'));
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const serialized = JSON.stringify(bundle);

test('indhic_elevenlabs declares a new package identity and local source input', () => {
  assert.equal(packageJson.name, '@dhee_ai/bundle-indhic-elevenlabs');
  assert.equal(bundle.id, 'indhic_elevenlabs');
  assert.equal(bundle.displayName, 'Indhic ElevenLabs');
  assert.equal(bundle.goal, 'final_video');
  assert.deepEqual(bundle.inputs.map((input) => input.id), ['source_video', 'elevenlabs_voice']);
  assert.equal(bundle.inputs.find((input) => input.id === 'source_video').path, 'inputs/source.mp4');
  assert.equal(bundle.inputs.find((input) => input.id === 'elevenlabs_voice').default, 'cgSgspJ2msm6clMCkdW9');
  assert.equal(serialized.includes('indic_video_localizer'), false);
  assert.match(bundle.summary, /Hindi, Malayalam, Telugu, and Kannada/i);
});

test('indhic_elevenlabs wires a single-speaker Indic dubbing pipeline', () => {
  const nodeIds = bundle.nodes.map((node) => node.id);
  assert.deepEqual(nodeIds, [
    'localization_plan',
    'language_plan',
    'segment_script',
    'localized_audio',
    'dubbed_video',
    'final_video',
  ]);
  assert.equal(serialized.includes('comfy.speech_to_speech'), false);
  assert.equal(serialized.includes('comfy.tts'), false);
  assert.equal(serialized.includes('qwen3'), false);
  assert.equal(bundle.nodes.find((node) => node.id === 'localization_plan').runner.tool, 'video.transcribe_translate');
  assert.equal(bundle.nodes.find((node) => node.id === 'language_plan').runner.tool, 'video.localization_extract');
  assert.equal(bundle.nodes.find((node) => node.id === 'segment_script').runner.tool, 'video.localization_extract');
  assert.equal(bundle.nodes.find((node) => node.id === 'localized_audio').runner.tool, 'elevenlabs.tts');
  assert.equal(bundle.nodes.find((node) => node.id === 'dubbed_video').kind, 'collection');
  assert.equal(bundle.nodes.find((node) => node.id === 'dubbed_video').itemSource, 'language_plan');
  assert.equal(bundle.nodes.find((node) => node.id === 'dubbed_video').runner.config.audioInput, 'localized_audio');
  assert.equal(bundle.nodes.find((node) => node.id === 'final_video').kind, 'collection');
  assert.equal(bundle.nodes.find((node) => node.id === 'final_video').itemSource, 'dubbed_video');
});

test('indhic_elevenlabs uses direct ElevenLabs API settings', () => {
  const ttsNode = bundle.nodes.find((node) => node.id === 'localized_audio');
  assert.equal(ttsNode.runner.config.textInput, 'segment_script');
  assert.equal(ttsNode.runner.config.textInputField, 'localizedText');
  assert.equal(ttsNode.runner.config.voiceInput, 'elevenlabs_voice');
  assert.equal(ttsNode.runner.config.modelId, 'eleven_multilingual_v2');
  assert.equal(ttsNode.runner.config.outputFormat, 'mp3_44100_128');
  assert.equal(ttsNode.runner.config.stability, 0.5);
  assert.equal(ttsNode.runner.config.similarityBoost, 0.75);
  assert.equal(ttsNode.runner.config.useSpeakerBoost, false);
  assert.equal(ttsNode.runner.config.style, 0);
  assert.equal(Object.hasOwn(ttsNode.runner.config, 'workflowPath'), false);
  assert.equal(Object.hasOwn(ttsNode.runner.config, 'dynamicFields'), false);
});

test('indhic_elevenlabs targets four Indic languages and captions with Whisper', () => {
  const localizationNode = bundle.nodes.find((node) => node.id === 'localization_plan');
  assert.equal(localizationNode.runner.config.maxSpeakers, 1);
  assert.equal(localizationNode.runner.config.localizationChunkSize, 1);
  assert.equal(localizationNode.runner.config.localizationAttempts, 4);
  assert.equal(localizationNode.runner.config.sourceSegmentGroupSize, 2);
  assert.equal(localizationNode.runner.config.sourceSegmentMaxDurationSeconds, 8);
  assert.deepEqual(localizationNode.runner.config.targetLanguages.map((language) => language.code), ['hi', 'ml', 'te', 'kn']);

  const dubbedNode = bundle.nodes.find((node) => node.id === 'dubbed_video');
  assert.equal(dubbedNode.outputs.pattern, 'assets/videos/dubbed/{{item_id}}.mp4');
  const finalNode = bundle.nodes.find((node) => node.id === 'final_video');
  assert.equal(finalNode.kind, 'collection');
  assert.equal(finalNode.outputs.pattern, 'assets/videos/final/{{item_id}}_captioned.mp4');
  assert.equal(finalNode.runner.config.asrEngine, 'whisper');
  assert.equal(finalNode.runner.config.canonicalTextInput, 'language_plan');
  assert.deepEqual(finalNode.runner.config.canonicalTextFields, ['segments.*.localizedText']);
  assert.deepEqual(['hi', 'ml', 'te', 'kn'].map((code) => finalNode.outputs.pattern.replace('{{item_id}}', code)), [
    'assets/videos/final/hi_captioned.mp4',
    'assets/videos/final/ml_captioned.mp4',
    'assets/videos/final/te_captioned.mp4',
    'assets/videos/final/kn_captioned.mp4',
  ]);
});

test('indhic_elevenlabs declares every external runner package', () => {
  const declared = new Set(Object.keys(bundle.dependencies.runners));
  const used = new Set(bundle.nodes.map((node) => node.runner.tool));
  assert.deepEqual([...used].filter((tool) => !declared.has(tool)), []);
  assert.equal(bundle.dependencies.runners['video.transcribe_translate'], '>=0.5.1');
  assert.equal(bundle.dependencies.runnerPackages['video.transcribe_translate'], '@dhee_ai/runner-video-localization');
  assert.equal(bundle.dependencies.runnerPackages['video.localization_extract'], '@dhee_ai/runner-video-localization');
  assert.equal(bundle.dependencies.runnerPackages['elevenlabs.tts'], '@dhee_ai/runner-elevenlabs-tts');
  assert.equal(bundle.dependencies.runnerPackages['video.dub_mux'], '@dhee_ai/runner-video-localization');
});

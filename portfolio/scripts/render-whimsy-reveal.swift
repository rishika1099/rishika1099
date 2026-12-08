// Original short reveal score using the built-in macOS General MIDI instruments.
// Render: swift scripts/render-whimsy-reveal.swift
// Encode the resulting WAV with ffmpeg at 160 kbps, -22 LUFS and a one-second tail fade.
// This is a local authoring utility, never part of a site build or page load.
import Foundation
import AVFoundation
import AudioToolbox

let engine = AVAudioEngine()
let strings = AVAudioUnitSampler()
let cello = AVAudioUnitSampler()
let harp = AVAudioUnitSampler()
let bank = URL(fileURLWithPath: "/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls")
let format = AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 2)!
for (sampler, program, volume, pan) in [(strings, UInt8(48), Float(0.65), Float(-0.15)), (cello, UInt8(42), Float(0.3), Float(0.18)), (harp, UInt8(46), Float(0.22), Float(0.3))] {
    engine.attach(sampler)
    try sampler.loadSoundBankInstrument(at: bank, program: program, bankMSB: UInt8(kAUSampler_DefaultMelodicBankMSB), bankLSB: 0)
    sampler.volume = volume
    sampler.pan = pan
    engine.connect(sampler, to: engine.mainMixerNode, format: format)
}
let reverb = AVAudioUnitReverb()
engine.attach(reverb)
reverb.loadFactoryPreset(.largeHall)
reverb.wetDryMix = 33
engine.connect(engine.mainMixerNode, to: reverb, format: format)
engine.connect(reverb, to: engine.outputNode, format: format)
try engine.enableManualRenderingMode(.offline, format: format, maximumFrameCount: 512)
try engine.start()
let buffer = AVAudioPCMBuffer(pcmFormat: engine.manualRenderingFormat, frameCapacity: 512)!
let output = try AVAudioFile(forWriting: URL(fileURLWithPath: "/tmp/celestial-orchestra.wav"), settings: format.settings)
struct Note { let sampler: AVAudioUnitSampler; let pitch: UInt8; let start: Double; let end: Double; let velocity: UInt8 }
let notes = [
 Note(sampler:cello,pitch:48,start:0,end:3.4,velocity:48), Note(sampler:cello,pitch:55,start:0.1,end:3.4,velocity:38),
 Note(sampler:strings,pitch:60,start:0.08,end:3.5,velocity:54),Note(sampler:strings,pitch:67,start:0.18,end:3.5,velocity:48),
 Note(sampler:strings,pitch:71,start:0.35,end:3.5,velocity:40),Note(sampler:strings,pitch:74,start:0.6,end:3.5,velocity:38),
 Note(sampler:strings,pitch:76,start:1.15,end:3.5,velocity:40),
 Note(sampler:harp,pitch:72,start:0.85,end:2.8,velocity:35),Note(sampler:harp,pitch:79,start:1.06,end:2.8,velocity:32),
 Note(sampler:harp,pitch:83,start:1.3,end:3.1,velocity:27),Note(sampler:harp,pitch:86,start:1.6,end:3.4,velocity:23)
]
var started = Set<Int>(), stopped = Set<Int>()
let total = Int64(5.8 * 44100)
while engine.manualRenderingSampleTime < total {
 let time = Double(engine.manualRenderingSampleTime) / 44100
 let swell = time < 1.8 ? 0.15 + 0.85 * pow(time / 1.8, 0.8) : max(0.0, 1.0 - (time - 1.8) / 2.0)
 for s in [strings,cello] { s.sendController(11, withValue:UInt8(min(110,max(0,swell*100))), onChannel:0) }
 for (i,n) in notes.enumerated() {
  if time >= n.start && !started.contains(i) { n.sampler.startNote(n.pitch, withVelocity:n.velocity, onChannel:0); started.insert(i) }
  if time >= n.end && !stopped.contains(i) { n.sampler.stopNote(n.pitch,onChannel:0); stopped.insert(i) }
 }
 let count = AVAudioFrameCount(min(512,total-engine.manualRenderingSampleTime))
 let status = try engine.renderOffline(count,to:buffer)
 if status == .success { try output.write(from:buffer) }
 else if status == .error { fatalError("Offline rendering failed") }
}
engine.stop()
print("Rendered original string ensemble and harp reveal")

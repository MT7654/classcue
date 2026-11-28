# Temporarily use a moderate playback level for the consented acoustic test.
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class EndpointEnumerator {}
[ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEndpointEnumerator {
 void EnumAudioEndpoints(int flow,uint stateMask,out IntPtr devices);
 void GetDefaultAudioEndpoint(int flow,int role,out IEndpointDevice device);
}
[ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEndpointDevice {void Activate(ref Guid iid,uint context,IntPtr activation,[MarshalAs(UnmanagedType.IUnknown)]out object value);}
[ComImport,Guid("5CDF2C82-841E-4546-9722-0CF74078229A"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEndpointVolume {
 void Register(IntPtr callback);void Unregister(IntPtr callback);void GetChannelCount(out uint count);
 void SetMasterVolumeLevel(float db,IntPtr context);void SetMasterVolumeLevelScalar(float value,IntPtr context);
 void GetMasterVolumeLevel(out float db);void GetMasterVolumeLevelScalar(out float value);
 void SetChannelVolumeLevel(uint channel,float db,IntPtr context);void SetChannelVolumeLevelScalar(uint channel,float value,IntPtr context);
 void GetChannelVolumeLevel(uint channel,out float db);void GetChannelVolumeLevelScalar(uint channel,out float value);
 void SetMute([MarshalAs(UnmanagedType.Bool)]bool muted,IntPtr context);void GetMute([MarshalAs(UnmanagedType.Bool)]out bool muted);
}
public sealed class RoomSpeaker {
 readonly IEndpointVolume volume;
 public RoomSpeaker(){IEndpointDevice device;((IEndpointEnumerator)new EndpointEnumerator()).GetDefaultAudioEndpoint(0,1,out device);object obj;var iid=typeof(IEndpointVolume).GUID;device.Activate(ref iid,23,IntPtr.Zero,out obj);volume=(IEndpointVolume)obj;}
 public float Level {get{float n;volume.GetMasterVolumeLevelScalar(out n);return n;}set{volume.SetMasterVolumeLevelScalar(value,IntPtr.Zero);}}
 public bool Muted {get{bool m;volume.GetMute(out m);return m;}set{volume.SetMute(value,IntPtr.Zero);}}
}
'@
$speaker = [RoomSpeaker]::new()
$originalLevel = $speaker.Level
$originalMute = $speaker.Muted
try {
  $speaker.Level = 0.70
  $speaker.Muted = $false
  node acceptance/physical.mjs @args
  $testExit = $LASTEXITCODE
} finally {
  $speaker.Muted = $originalMute
  $speaker.Level = $originalLevel
  if ($speaker.Muted -ne $originalMute -or [Math]::Abs($speaker.Level - $originalLevel) -gt 0.001) {
    throw 'Speaker settings were not restored.'
  }
  Write-Output 'Original speaker settings restored.'
}
exit $testExit


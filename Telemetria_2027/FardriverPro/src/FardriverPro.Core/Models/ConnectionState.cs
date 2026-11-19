namespace FardriverPro.Core.Models;

/// <summary>
/// Estado explícito da conexão serial para distinguir zero real (0 RPM / 0 V) de perda de comunicação.
/// </summary>
public enum ConnectionState
{
    Disconnected = 0,
    Connecting = 1,
    ConnectedLive = 2,
    Stale = 3,
    Faulted = 4
}

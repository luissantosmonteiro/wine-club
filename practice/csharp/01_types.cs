// Kata 01, worked example: how many wines of each type?
using System.Text.Encodings.Web;
using System.Text.Json;

using var club = JsonDocument.Parse(File.ReadAllText(args[0]));

var rows = club.RootElement.GetProperty("wines").EnumerateArray()
    .GroupBy(w => w.GetProperty("type").GetString() ?? "unknown")
    .OrderByDescending(g => g.Count())
    .ThenBy(g => g.Key, StringComparer.Ordinal)
    .Select(g => $"[{Quote(g.Key)},{g.Count()}]");

Console.WriteLine($"[{string.Join(",", rows)}]");

static string Quote(string s) => $"\"{JavaScriptEncoder.UnsafeRelaxedJsonEscaping.Encode(s)}\"";

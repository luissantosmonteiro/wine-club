// Kata 01, worked example: how many wines of each type?
import Foundation

struct Wine: Decodable { let type: String? }
struct Club: Decodable { let wines: [Wine] }

let data = try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))
let club = try JSONDecoder().decode(Club.self, from: data)

let counts = Dictionary(grouping: club.wines) { $0.type ?? "unknown" }.mapValues(\.count)
let rows = counts.sorted { ($1.value, $0.key) < ($0.value, $1.key) }.map { [$0.key, $0.value] as [Any] }
print(String(data: try JSONSerialization.data(withJSONObject: rows), encoding: .utf8)!)

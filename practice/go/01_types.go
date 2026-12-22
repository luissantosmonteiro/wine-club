// Kata 01, worked example: how many wines of each type?
package main

import (
	"encoding/json"
	"log"
	"os"
	"sort"
)

type club struct {
	Wines []struct{ Type *string }
}

func main() {
	raw, err := os.ReadFile(os.Args[1])
	if err != nil {
		log.Fatal(err)
	}
	var c club
	if err := json.Unmarshal(raw, &c); err != nil {
		log.Fatal(err)
	}
	counts := map[string]int{}
	for _, w := range c.Wines {
		t := "unknown"
		if w.Type != nil {
			t = *w.Type
		}
		counts[t]++
	}
	rows := [][2]any{}
	for t, n := range counts {
		rows = append(rows, [2]any{t, n})
	}
	sort.Slice(rows, func(i, j int) bool {
		a, b := rows[i], rows[j]
		if a[1] != b[1] {
			return a[1].(int) > b[1].(int)
		}
		return a[0].(string) < b[0].(string)
	})
	if err := json.NewEncoder(os.Stdout).Encode(rows); err != nil {
		log.Fatal(err)
	}
}

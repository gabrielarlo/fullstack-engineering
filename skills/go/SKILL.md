---
name: go
description: Go 1.24: generics, context, testing, modules. Use for Go services/CLIs.
compatibility: coding-agent
---

# Go 1.24

Latest 2026-11: **Go 1.24.x** (1.23 still maintained), `go vet`/`staticcheck`, `golangci-lint`.

## Quick patterns

Module + context + generics:

```go
module example.com/app
go 1.24
```

```go
func Fetch[T any](ctx context.Context, id string) (T, error) {
    var v T
    req, _ := http.NewRequestWithContext(ctx, "GET", "/"+id, nil)
    // ...
    return v, nil
}
func Handle(w http.ResponseWriter, r *http.Request) {
    v, err := Fetch[User](r.Context(), "1")
    if err != nil { http.Error(w, err.Error(), 500); return }
    json.NewEncoder(w).Encode(v)
}
```

Testing table-driven:

```go
func TestAdd(t *testing.T) {
    tests := []struct{ a,b, want int }{{1,2,3}}
    for _, tt := range tests {
        if got := Add(tt.a, tt.b); got != tt.want { t.Fatalf("got %d want %d", got, tt.want) }
    }
}
```

## Pitfalls

- Check `err` always; wrap with `fmt.Errorf("…: %w", err)`; never ignore `context.Canceled`.
- Copy `*http.Request` via `WithContext`; close `resp.Body`.
- `go vet` + `golangci-lint` before PR; `go mod tidy` committed.

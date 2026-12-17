# DevDrill — Programming Language Catalog

DevDrill separates **Programming Languages** (`ProgrammingLanguage` + `DomainLanguage`) cleanly from engineering domains and frameworks.

- **Total Seeded Programming Languages:** `72`
- **Total Domain-Language Associations:** `214`
- **Source of Truth:** [`src/config/taxonomy/languages.ts`](../src/config/taxonomy/languages.ts)

## Catalog Breakdown by Ecosystem

1. **Web & Mainstream Application (14):** JavaScript, TypeScript, Python, Java, C#, Go, Rust, C++, C, PHP, Ruby, Kotlin, Swift, Dart.
2. **Query, Markup & Styling (8):** SQL, PL/pgSQL, T-SQL, PL/SQL, GraphQL SDL, Cypher, HTML, CSS.
3. **Functional & Concurrent (12):** Scala, Elixir, Erlang, Haskell, OCaml, F#, Clojure, Elm *(LEGACY)*, ReScript *(EMERGING)*, Gleam *(EMERGING)*, Racket, Common Lisp *(LEGACY)*.
4. **Systems, Native & Low-Level (8):** Zig *(EMERGING)*, Nim *(EMERGING)*, Odin *(EMERGING)*, D *(LEGACY)*, Ada *(LEGACY)*, Assembly (x86-64 / ARM64), WebAssembly (WAT/Wasm), Objective-C *(LEGACY)*.
5. **Data Science, Scientific & Numerical (5):** R, Julia, MATLAB, Fortran *(LEGACY)*, SAS *(LEGACY)*.
6. **Shell, Scripting & Infrastructure DSLs (9):** Bash / POSIX Shell, PowerShell, Lua, Perl *(LEGACY)*, Groovy, HCL (Terraform), Nix *(EMERGING)*, Rego (OPA), AWK.
7. **Shaders & GPU Compute (5):** GLSL, HLSL, WGSL *(EMERGING)*, CUDA C++, GDScript.
8. **Blockchain & Smart Contracts (4):** Solidity, Vyper, Move *(EMERGING)*, Cairo *(EMERGING)*.
9. **Hardware Description & Enterprise Legacy (7):** Verilog / SystemVerilog, VHDL, Apex, ABAP, COBOL *(LEGACY)*, Visual Basic .NET *(LEGACY)*, CoffeeScript *(DEPRECATED)*.

Each language stores `slug`, `name`, `family`, `typingSystem`, `executionModel`, `aliases`, `lifecycle` (`ACTIVE` | `EMERGING` | `LEGACY` | `DEPRECATED`), and explicit `DomainLanguage` links to relevant domains.

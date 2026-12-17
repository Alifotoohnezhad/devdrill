import type { DomainId, TechnologyLifecycle } from "@/types";

export interface ProgrammingLanguageSeed {
  slug: string;
  name: string;
  family: string;
  typingSystem: string;
  executionModel: string;
  aliases: string[];
  lifecycle: TechnologyLifecycle;
  domains: DomainId[];
}

/**
 * Master Programming Language Catalog (72 languages)
 * Separated cleanly from domains and frameworks (PART 29).
 */
export const PROGRAMMING_LANGUAGES: readonly ProgrammingLanguageSeed[] = [
  // Web & Mainstream Application
  { slug: "javascript", name: "JavaScript", family: "ECMAScript", typingSystem: "Dynamic", executionModel: "JIT / Interpreted", aliases: ["js", "ecmascript", "es6", "es2024"], lifecycle: "ACTIVE", domains: ["frontend", "backend", "fullstack", "mobile", "desktop", "qa", "automation", "developer_tools"] },
  { slug: "typescript", name: "TypeScript", family: "ECMAScript", typingSystem: "Static (Structural)", executionModel: "Transpiled to JS", aliases: ["ts"], lifecycle: "ACTIVE", domains: ["frontend", "backend", "fullstack", "mobile", "desktop", "qa", "developer_tools", "ux_accessibility"] },
  { slug: "python", name: "Python", family: "Multi-paradigm", typingSystem: "Dynamic (Optional Hints)", executionModel: "Interpreted / Bytecode", aliases: ["py", "python3"], lifecycle: "ACTIVE", domains: ["backend", "fullstack", "data_engineering", "data_science", "aiml", "devops", "security", "qa", "automation", "algorithms"] },
  { slug: "java", name: "Java", family: "JVM", typingSystem: "Static", executionModel: "JVM Bytecode / JIT", aliases: ["jvm", "jdk"], lifecycle: "ACTIVE", domains: ["backend", "mobile", "desktop", "data_engineering", "enterprise", "algorithms", "architecture", "qa"] },
  { slug: "csharp", name: "C#", family: ".NET", typingSystem: "Static", executionModel: "CLR / JIT / AOT", aliases: ["c#", "cs", "dotnet"], lifecycle: "ACTIVE", domains: ["backend", "fullstack", "desktop", "gamedev", "enterprise", "qa"] },
  { slug: "go", name: "Go", family: "C-Family", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["golang"], lifecycle: "ACTIVE", domains: ["backend", "devops", "networking", "performance", "developer_tools", "architecture", "security"] },
  { slug: "rust", name: "Rust", family: "Systems", typingSystem: "Static (Ownership)", executionModel: "Compiled Native (LLVM)", aliases: ["rs"], lifecycle: "ACTIVE", domains: ["backend", "desktop", "embedded", "gamedev", "web3", "compiler", "performance", "security", "developer_tools"] },
  { slug: "cpp", name: "C++", family: "C-Family", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["c++", "cxx", "cpp20"], lifecycle: "ACTIVE", domains: ["gamedev", "embedded", "compiler", "desktop", "algorithms", "performance", "networking", "backend"] },
  { slug: "c", name: "C", family: "C-Family", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["c99", "c11"], lifecycle: "ACTIVE", domains: ["embedded", "compiler", "networking", "security", "performance", "algorithms"] },
  { slug: "php", name: "PHP", family: "C-Family", typingSystem: "Dynamic / Gradual", executionModel: "Interpreted / JIT", aliases: ["php8"], lifecycle: "ACTIVE", domains: ["backend", "fullstack", "enterprise"] },
  { slug: "ruby", name: "Ruby", family: "Object-Oriented", typingSystem: "Dynamic", executionModel: "Interpreted / YJIT", aliases: ["rb"], lifecycle: "ACTIVE", domains: ["backend", "fullstack", "automation", "qa"] },
  { slug: "kotlin", name: "Kotlin", family: "JVM / Multiplatform", typingSystem: "Static", executionModel: "JVM / Native / JS", aliases: ["kt"], lifecycle: "ACTIVE", domains: ["mobile", "backend", "fullstack"] },
  { slug: "swift", name: "Swift", family: "Apple / LLVM", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["ios swift"], lifecycle: "ACTIVE", domains: ["mobile", "desktop"] },
  { slug: "dart", name: "Dart", family: "C-Family", typingSystem: "Static (Sound Null)", executionModel: "JIT / AOT Native", aliases: ["flutter dart"], lifecycle: "ACTIVE", domains: ["mobile", "desktop", "frontend", "backend"] },

  // Query, Markup & Styling Languages
  { slug: "sql", name: "SQL", family: "Declarative Query", typingSystem: "Static", executionModel: "Query Planner", aliases: ["structured query language", "ansi sql"], lifecycle: "ACTIVE", domains: ["database", "backend", "fullstack", "data_engineering", "data_science"] },
  { slug: "plpgsql", name: "PL/pgSQL", family: "Procedural SQL", typingSystem: "Static", executionModel: "Database Engine", aliases: ["pg procedural sql"], lifecycle: "ACTIVE", domains: ["database"] },
  { slug: "tsql", name: "T-SQL", family: "Procedural SQL", typingSystem: "Static", executionModel: "SQL Server Engine", aliases: ["transact-sql"], lifecycle: "ACTIVE", domains: ["database", "enterprise"] },
  { slug: "plsql", name: "PL/SQL", family: "Procedural SQL", typingSystem: "Static", executionModel: "Oracle DB Engine", aliases: ["oracle plsql"], lifecycle: "ACTIVE", domains: ["database", "enterprise"] },
  { slug: "graphql-sdl", name: "GraphQL SDL", family: "Query Language", typingSystem: "Static", executionModel: "Schema Execution", aliases: ["gql"], lifecycle: "ACTIVE", domains: ["frontend", "backend", "fullstack", "developer_tools"] },
  { slug: "cypher", name: "Cypher", family: "Graph Query", typingSystem: "Dynamic", executionModel: "Graph DB Engine", aliases: ["neo4j cypher"], lifecycle: "ACTIVE", domains: ["database"] },
  { slug: "html", name: "HTML", family: "Markup", typingSystem: "Schema-based", executionModel: "Browser Parser", aliases: ["html5", "semantic html"], lifecycle: "ACTIVE", domains: ["frontend", "fullstack", "ux_accessibility"] },
  { slug: "css", name: "CSS", family: "Stylesheet", typingSystem: "Declarative", executionModel: "Browser Layout Engine", aliases: ["css3"], lifecycle: "ACTIVE", domains: ["frontend", "fullstack", "ux_accessibility"] },

  // Functional & Concurrent Languages
  { slug: "scala", name: "Scala", family: "JVM / Functional", typingSystem: "Static", executionModel: "JVM Bytecode", aliases: ["scala3"], lifecycle: "ACTIVE", domains: ["backend", "data_engineering", "data_science", "compiler"] },
  { slug: "elixir", name: "Elixir", family: "BEAM / Functional", typingSystem: "Dynamic", executionModel: "BEAM VM", aliases: ["ex"], lifecycle: "ACTIVE", domains: ["backend", "networking", "architecture"] },
  { slug: "erlang", name: "Erlang", family: "BEAM / Functional", typingSystem: "Dynamic", executionModel: "BEAM VM", aliases: ["erl", "otp"], lifecycle: "ACTIVE", domains: ["backend", "networking", "performance"] },
  { slug: "haskell", name: "Haskell", family: "Pure Functional", typingSystem: "Static (HM)", executionModel: "Compiled Native (GHC)", aliases: ["hs"], lifecycle: "ACTIVE", domains: ["compiler", "backend", "algorithms"] },
  { slug: "ocaml", name: "OCaml", family: "ML / Functional", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["ml"], lifecycle: "ACTIVE", domains: ["compiler", "algorithms"] },
  { slug: "fsharp", name: "F#", family: ".NET / Functional", typingSystem: "Static", executionModel: "CLR", aliases: ["f#", "fs"], lifecycle: "ACTIVE", domains: ["backend", "data_science", "enterprise"] },
  { slug: "clojure", name: "Clojure", family: "Lisp / JVM", typingSystem: "Dynamic", executionModel: "JVM / JS", aliases: ["clj"], lifecycle: "ACTIVE", domains: ["backend", "data_engineering"] },
  { slug: "elm", name: "Elm", family: "Pure Functional", typingSystem: "Static", executionModel: "Compiled to JS", aliases: [], lifecycle: "LEGACY", domains: ["frontend"] },
  { slug: "rescript", name: "ReScript", family: "ML / Web", typingSystem: "Static", executionModel: "Compiled to JS", aliases: ["reasonml"], lifecycle: "EMERGING", domains: ["frontend"] },
  { slug: "gleam", name: "Gleam", family: "BEAM / Static", typingSystem: "Static", executionModel: "BEAM / JS", aliases: [], lifecycle: "EMERGING", domains: ["backend"] },
  { slug: "racket", name: "Racket", family: "Lisp / Scheme", typingSystem: "Dynamic / Typed", executionModel: "Bytecode / JIT", aliases: ["scheme"], lifecycle: "ACTIVE", domains: ["compiler", "algorithms"] },
  { slug: "common-lisp", name: "Common Lisp", family: "Lisp", typingSystem: "Dynamic", executionModel: "Compiled / Interpreted", aliases: ["lisp"], lifecycle: "LEGACY", domains: ["compiler", "aiml"] },

  // Systems, Emerging Native & Low-Level
  { slug: "zig", name: "Zig", family: "Systems", typingSystem: "Static", executionModel: "Compiled Native", aliases: [], lifecycle: "EMERGING", domains: ["embedded", "compiler", "performance", "gamedev"] },
  { slug: "nim", name: "Nim", family: "Systems", typingSystem: "Static", executionModel: "Compiled via C/LLVM", aliases: [], lifecycle: "EMERGING", domains: ["performance", "developer_tools"] },
  { slug: "odin", name: "Odin", family: "Systems", typingSystem: "Static", executionModel: "Compiled Native", aliases: [], lifecycle: "EMERGING", domains: ["gamedev", "performance"] },
  { slug: "d", name: "D", family: "Systems", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["dlang"], lifecycle: "LEGACY", domains: ["performance", "compiler"] },
  { slug: "ada", name: "Ada", family: "Safety-Critical", typingSystem: "Static (Strong)", executionModel: "Compiled Native", aliases: ["spark ada"], lifecycle: "LEGACY", domains: ["embedded"] },
  { slug: "assembly", name: "Assembly (x86-64 / ARM64)", family: "Low-Level", typingSystem: "Untyped", executionModel: "Machine Code", aliases: ["asm", "x86", "arm64"], lifecycle: "ACTIVE", domains: ["embedded", "compiler", "security", "performance"] },
  { slug: "webassembly", name: "WebAssembly (WAT/Wasm)", family: "Portable Binary", typingSystem: "Static", executionModel: "Sandbox VM", aliases: ["wasm", "wat"], lifecycle: "ACTIVE", domains: ["frontend", "compiler", "performance", "developer_tools"] },
  { slug: "objective-c", name: "Objective-C", family: "Apple / C-Family", typingSystem: "Dynamic / Static", executionModel: "Compiled Native", aliases: ["objc"], lifecycle: "LEGACY", domains: ["mobile", "desktop"] },

  // Data Science, Scientific & Numerical
  { slug: "r", name: "R", family: "Statistical", typingSystem: "Dynamic", executionModel: "Interpreted", aliases: ["rlang"], lifecycle: "ACTIVE", domains: ["data_science", "aiml"] },
  { slug: "julia", name: "Julia", family: "Scientific", typingSystem: "Dynamic (Multiple Dispatch)", executionModel: "LLVM JIT", aliases: ["jl"], lifecycle: "ACTIVE", domains: ["data_science", "aiml", "performance"] },
  { slug: "matlab", name: "MATLAB", family: "Numerical", typingSystem: "Dynamic", executionModel: "Interpreted / JIT", aliases: [], lifecycle: "ACTIVE", domains: ["data_science", "embedded", "aiml"] },
  { slug: "fortran", name: "Fortran", family: "Scientific", typingSystem: "Static", executionModel: "Compiled Native", aliases: ["f90"], lifecycle: "LEGACY", domains: ["performance", "data_science"] },
  { slug: "sas", name: "SAS", family: "Statistical", typingSystem: "Dynamic", executionModel: "Runtime Engine", aliases: [], lifecycle: "LEGACY", domains: ["data_science", "enterprise"] },

  // Scripting, Shell & Infrastructure DSLs
  { slug: "bash", name: "Bash / POSIX Shell", family: "Shell", typingSystem: "Dynamic", executionModel: "Interpreted", aliases: ["sh", "shell", "zsh"], lifecycle: "ACTIVE", domains: ["devops", "security", "automation", "developer_tools"] },
  { slug: "powershell", name: "PowerShell", family: "Shell", typingSystem: "Dynamic (Object)", executionModel: ".NET Runtime", aliases: ["pwsh", "ps1"], lifecycle: "ACTIVE", domains: ["devops", "security", "automation", "enterprise"] },
  { slug: "lua", name: "Lua", family: "Embeddable Scripting", typingSystem: "Dynamic", executionModel: "Register VM / LuaJIT", aliases: ["luajit"], lifecycle: "ACTIVE", domains: ["gamedev", "networking", "database", "developer_tools"] },
  { slug: "perl", name: "Perl", family: "Scripting", typingSystem: "Dynamic", executionModel: "Interpreted", aliases: [], lifecycle: "LEGACY", domains: ["devops", "automation", "security"] },
  { slug: "groovy", name: "Groovy", family: "JVM Scripting", typingSystem: "Dynamic / Static", executionModel: "JVM", aliases: ["jenkinsfile"], lifecycle: "ACTIVE", domains: ["devops", "qa", "enterprise"] },
  { slug: "hcl", name: "HCL (Terraform)", family: "Infrastructure DSL", typingSystem: "Declarative", executionModel: "IaC Engine", aliases: ["terraform hcl"], lifecycle: "ACTIVE", domains: ["devops"] },
  { slug: "nix", name: "Nix", family: "Pure Functional DSL", typingSystem: "Dynamic", executionModel: "Lazy Evaluator", aliases: ["nixos"], lifecycle: "EMERGING", domains: ["devops", "developer_tools"] },
  { slug: "rego", name: "Rego (OPA)", family: "Policy DSL", typingSystem: "Declarative", executionModel: "Policy Engine", aliases: ["opa"], lifecycle: "ACTIVE", domains: ["security", "devops"] },
  { slug: "awk", name: "AWK", family: "Text Processing", typingSystem: "Dynamic", executionModel: "Interpreted", aliases: ["gawk"], lifecycle: "ACTIVE", domains: ["devops", "automation"] },

  // Game Shaders & GPU Compute
  { slug: "glsl", name: "GLSL", family: "Shader", typingSystem: "Static", executionModel: "GPU Pipeline", aliases: ["opengl shader"], lifecycle: "ACTIVE", domains: ["gamedev", "frontend"] },
  { slug: "hlsl", name: "HLSL", family: "Shader", typingSystem: "Static", executionModel: "GPU Pipeline", aliases: ["directx shader"], lifecycle: "ACTIVE", domains: ["gamedev"] },
  { slug: "wgsl", name: "WGSL", family: "Shader", typingSystem: "Static", executionModel: "WebGPU Pipeline", aliases: ["webgpu shader"], lifecycle: "EMERGING", domains: ["gamedev", "frontend"] },
  { slug: "cuda", name: "CUDA C++", family: "GPU Compute", typingSystem: "Static", executionModel: "NVIDIA GPU", aliases: ["nvcc"], lifecycle: "ACTIVE", domains: ["aiml", "gamedev", "performance"] },
  { slug: "gdscript", name: "GDScript", family: "Game Scripting", typingSystem: "Gradual", executionModel: "Godot VM", aliases: ["godot script"], lifecycle: "ACTIVE", domains: ["gamedev"] },

  // Blockchain & Smart Contract Languages
  { slug: "solidity", name: "Solidity", family: "Smart Contract", typingSystem: "Static", executionModel: "EVM Bytecode", aliases: ["sol"], lifecycle: "ACTIVE", domains: ["web3", "security"] },
  { slug: "vyper", name: "Vyper", family: "Smart Contract", typingSystem: "Static", executionModel: "EVM Bytecode", aliases: [], lifecycle: "ACTIVE", domains: ["web3"] },
  { slug: "move", name: "Move", family: "Smart Contract", typingSystem: "Static (Linear)", executionModel: "Move VM", aliases: ["sui move", "aptos move"], lifecycle: "EMERGING", domains: ["web3"] },
  { slug: "cairo", name: "Cairo", family: "ZK Smart Contract", typingSystem: "Static", executionModel: "Starknet VM", aliases: [], lifecycle: "EMERGING", domains: ["web3"] },

  // Hardware Description & Enterprise Legacy
  { slug: "verilog", name: "Verilog / SystemVerilog", family: "HDL", typingSystem: "Hardware Static", executionModel: "Synthesis / Simulation", aliases: ["systemverilog"], lifecycle: "ACTIVE", domains: ["embedded"] },
  { slug: "vhdl", name: "VHDL", family: "HDL", typingSystem: "Hardware Static", executionModel: "Synthesis / Simulation", aliases: [], lifecycle: "ACTIVE", domains: ["embedded"] },
  { slug: "apex", name: "Apex", family: "Enterprise Cloud", typingSystem: "Static", executionModel: "Salesforce Runtime", aliases: ["salesforce apex"], lifecycle: "ACTIVE", domains: ["enterprise"] },
  { slug: "abap", name: "ABAP", family: "Enterprise ERP", typingSystem: "Static", executionModel: "SAP NetWeaver", aliases: ["sap abap"], lifecycle: "ACTIVE", domains: ["enterprise"] },
  { slug: "cobol", name: "COBOL", family: "Mainframe Legacy", typingSystem: "Static", executionModel: "Compiled Mainframe", aliases: [], lifecycle: "LEGACY", domains: ["enterprise"] },
  { slug: "vbnet", name: "Visual Basic .NET", family: ".NET Legacy", typingSystem: "Static", executionModel: "CLR", aliases: ["vb.net"], lifecycle: "LEGACY", domains: ["enterprise", "desktop"] },
  { slug: "coffeescript", name: "CoffeeScript", family: "Transpiled JS", typingSystem: "Dynamic", executionModel: "Transpiled to JS", aliases: ["coffee"], lifecycle: "DEPRECATED", domains: ["frontend"] },
] as const;

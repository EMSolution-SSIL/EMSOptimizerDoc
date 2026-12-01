---
sidebar_position: 4
---

# Optimization problem configuration (`optimization_problem.yaml`)

`optimization_problem.yaml` defines the analysis cases to run, artifacts passed between cases, and the optimization objectives, constraints, and metrics.

:::info
For configuration details and examples, see [Getting Started > Optimization Problem](../getting-started/opt_problem.md).
For evaluation-function implementations, see [Evaluation Function Examples](./opt_problem_ex.md).
:::

## Format

Notation: `{setting name}: {type} = default value`  
Options without a default value are required.

```yaml
case_names: list[str]
case_dependencies: dict[str, CaseDependency] = {}
objectives: list[OptimizationProblemFunction] = []
ineq_constraints: list[OptimizationProblemFunction] = []
eq_constraints: list[OptimizationProblemFunction] = []
other_metrics: list[OptimizationProblemFunction] = []
```


`CaseDependency` specifies artifacts to pass from an earlier analysis case.

```yaml
source_case: str
include: list[str] = ["*"]
mesh_input: CaseMeshInput | Null = Null
```


`CaseMeshInput` specifies that a transferred artifact will be used as the destination case's analysis mesh.

```yaml
artifact: str
format: "gmsh" | "nastran_bdf" = "gmsh"
```


`OptimizationProblemFunction` is the common configuration for objectives, constraints, and metrics.

```yaml
function_name: str
case_name: str | Null = Null
kwargs: dict[str, Any] = {}
coefficient: float = 1.0
normalization_const: float = 1.0
baseline: float = 0.0
```


## Details

| Option | Type | Description |
| --- | --- | --- |
| `case_names` | `list[str]` | Analysis case names in execution order. At least one is required. |
| `case_dependencies` | `dict[str, CaseDependency]` | Artifacts to pass between analysis cases. No transfer occurs when omitted. |
| `objectives` | `list[OptimizationProblemFunction]` | List of objective functions. |
| `ineq_constraints` | `list[OptimizationProblemFunction]` | List of inequality constraints. |
| `eq_constraints` | `list[OptimizationProblemFunction]` | List of equality constraints. |
| `other_metrics` | `list[OptimizationProblemFunction]` | Additional metrics not used to determine the optimization result. |

### Analysis cases (`case_names`)

List analysis case names in execution order in `case_names`.

```yaml
case_names:
  - transient
  - transient_post
```


In this example, `transient` runs before `transient_post`. This order does not depend on `case_dependencies`.

### Transferring artifacts between cases (`case_dependencies`)

With `case_dependencies`, files or directories produced by an earlier analysis case for **the same individual** can be copied before a later case runs.  
For example, a later case can use a mesh or post-processing data from an earlier electromagnetic field analysis.  

:::info
For a multiphysics optimization example using this transfer feature, see the [Showcase](../../showcase/IPM8P48S/pto_multiphysics.md).
:::

#### Configuration example

```yaml
case_names:
  - transient
  - transient_post

case_dependencies:
  transient_post:              # 成果物を受け取る解析ケース
    source_case: transient     # 成果物を生成した先行解析ケース
    include:
      - "rotor_mesh2D.msh"    # コピーする成果物（ファイル名は例）
```


After `transient` succeeds, this example copies `rotor_mesh2D.msh` from its working directory into the `transient_post` working directory, then runs `transient_post`. `rotor_mesh2D.msh` is an example filename; specify artifacts actually produced by the earlier case.

#### `CaseDependency` options

| Option | Type | Required/default | Description |
| --- | --- | --- | --- |
| `source_case` | `str` | Required | Name of the source analysis case that produced the artifacts. |
| `include` | `list[str]` | `['*']` | List of relative glob patterns for files and directories to copy. |
| `mesh_input` | `CaseMeshInput` | `Null` | Uses a transferred artifact as the destination case's analysis mesh. |

Each `case_dependencies` key (such as `transient_post`) names the **destination analysis case**. Its `source_case` names the source.

Multiple patterns may be specified in `include`.

```yaml
case_dependencies:
  transient_post:
    source_case: transient
    include:
      - "*.msh"
      - "post_geom"
```


Here, files matching `*.msh` and the artifact matching `post_geom` are transferred. For a directory, its contents are copied with the relative directory structure preserved.

Omitting `include` applies `["*"]`. To avoid unintended transfers, explicitly list the artifacts needed in normal use.

#### Selecting a transferred mesh (`mesh_input`)

Set `mesh_input` to use a file copied through `include` as the destination case's **analysis mesh**. Omit it if artifacts only need to be copied.

| Option | Type | Required/default | Description |
| --- | --- | --- | --- |
| `artifact` | `str` | Required | Path of the mesh artifact relative to the source case's working directory. It must match a pattern in `include`. |
| `format` | `"gmsh" / "nastran_bdf"` | `"gmsh"` | Mesh format: `gmsh` for Gmsh or `nastran_bdf` for Nastran BDF. |

Specify a filename or relative path for `artifact`. Absolute paths, drive prefixes, parent-directory `..`, and glob characters (`*`, `?`, `[`, `]`) are not allowed. `artifact` and `format` are the only allowed `mesh_input` fields.

The way the mesh is used depends on the destination analysis. Its input filename is determined by the destination configuration, so `mesh_input` does not specify an output filename.

| Destination analysis | `format` | Mesh handling |
| --- | --- | --- |
| pyemsol | `gmsh` | Places the transferred Gmsh mesh at `design_target_filename` in `machine.yaml` for analysis. |
| eMachineSim structural analysis | `gmsh` | Converts the transferred Gmsh mesh to BDF and places it at `10_1_Input_Files.MESH_FILE` in the input JSON. With `nastran_bdf`, places the BDF directly. |
| eMachineSim thermal analysis | `nastran_bdf` | Places the BDF at `mesh.file` in the input JSON without conversion. The input JSON must also set `mesh.format` to `nastran_bdf`. |

The transferred mesh must already have materials assigned. Material assignment by level set, on/off, or density is not repeated after transfer.

The following example passes a Gmsh mesh from electromagnetic field analysis to a later pyemsol case, then a BDF to thermal analysis. `post_geom` is the BDF artifact produced by `transient_post`.

```yaml
case_names:
  - transient
  - transient_post
  - thermal

case_dependencies:
  transient_post:
    source_case: transient
    include:
      - rotor_mesh2D.msh
    mesh_input:
      artifact: rotor_mesh2D.msh
      format: gmsh
  thermal:
    source_case: transient_post
    include:
      - post_geom
    mesh_input:
      artifact: post_geom
      format: nastran_bdf
```


To pass a Gmsh mesh to structural analysis, specify `structural` as the destination:

```yaml
case_dependencies:
  structural:
    source_case: transient
    include:
      - rotor_mesh2D.msh
    mesh_input:
      artifact: rotor_mesh2D.msh
      format: gmsh
```


#### Execution order and constraints

- Both `source_case` and destination case must be defined in `case_names`.
- `source_case` must appear **before** the destination in `case_names`.
- Each destination case can have only one `source_case`.
- `include` must contain at least one distinct pattern. Empty strings, absolute paths, and patterns containing parent-directory `..` are not allowed.
- The destination case's own input JSON (`<case_name>.json`) is not overwritten.
- pyemsol and eMachineSim analysis output `output.json` is not copied.
- If the source case fails, a specified artifact is missing, or a path is invalid, the later case is skipped and **the individual's analysis fails**.

### Objectives, constraints, and metrics (`OptimizationProblemFunction`)

Each item in `objectives`, `ineq_constraints`, `eq_constraints`, and `other_metrics` uses the same `OptimizationProblemFunction` format.

| Option | Type | Description |
| --- | --- | --- |
| `function_name` | `str` | Evaluation function name. |
| `case_name` | `str \| Null` | Analysis case used to calculate the function. Defaults to the first case. |
| `kwargs` | `dict[str, Any]` | Keyword arguments passed to the evaluation function. |
| `coefficient` | `float` | Coefficient applied to the result (default: `1.0`). |
| `normalization_const` | `float` | Constant used to normalize the result (default: `1.0`). |
| `baseline` | `float` | Baseline value applied to the result (default: `0.0`). |

```yaml
objectives:
  - function_name: torque_ripple_percentage
    case_name: transient

ineq_constraints:
  - function_name: average_torque
    case_name: transient
    coefficient: -1.0
    baseline: 160.0
```


For evaluation-function implementations, see [Evaluation Function Examples](./opt_problem_ex.md).

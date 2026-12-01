---
sidebar_position: 4
---

# 最適化問題の設定（optimization_problem.yaml）

`optimization_problem.yaml`では、実行する解析ケース、解析ケース間で引き継ぐ成果物、および最適化の目的関数・制約条件・評価指標を定義します。

:::info
各コンフィグの詳細や具体例については[基本の使い方 > 最適化問題の設定](../getting-started/opt_problem.md)をご覧ください。
評価用関数の実装例については[評価用関数実装例](./opt_problem_ex.md)をご覧ください。
:::

## Format

凡例：`{設定項目名}: {型名} = デフォルト値`  
デフォルト値のないものは設定必須項目です。

```yaml
case_names: list[str]
case_dependencies: dict[str, CaseDependency] = {}
objectives: list[OptimizationProblemFunction] = []
ineq_constraints: list[OptimizationProblemFunction] = []
eq_constraints: list[OptimizationProblemFunction] = []
other_metrics: list[OptimizationProblemFunction] = []
```

`CaseDependency`は、先行する解析ケースから成果物を引き継ぐための設定です。

```yaml
source_case: str
include: list[str] = ["*"]
mesh_input: CaseMeshInput | Null = Null
```

`CaseMeshInput`は、引き継いだ成果物をコピー先ケースの解析メッシュとして使用するための設定です。

```yaml
artifact: str
format: "gmsh" | "nastran_bdf" = "gmsh"
```

`OptimizationProblemFunction`は、目的関数・制約条件・評価指標に共通する設定です。

```yaml
function_name: str
case_name: str | Null = Null
kwargs: dict[str, Any] = {}
coefficient: float = 1.0
normalization_const: float = 1.0
baseline: float = 0.0
```

## Details

| 設定項目 | 型 | 説明 |
| --- | --- | --- |
| `case_names` | `list[str]` | 実行する解析ケース名を、実行順に列挙します。少なくとも1つ必要です。 |
| `case_dependencies` | `dict[str, CaseDependency]` | 解析ケース間で引き継ぐ成果物を指定します。省略時は引き継ぎを行いません。 |
| `objectives` | `list[OptimizationProblemFunction]` | 目的関数のリスト。 |
| `ineq_constraints` | `list[OptimizationProblemFunction]` | 不等式制約のリスト。 |
| `eq_constraints` | `list[OptimizationProblemFunction]` | 等式制約のリスト。 |
| `other_metrics` | `list[OptimizationProblemFunction]` | 最適化の判定に使用しない追加評価指標のリスト。 |

### 解析ケースの設定（`case_names`）

`case_names`には、解析ケース名を実行する順番で指定します。

```yaml
case_names:
  - transient
  - transient_post
```

この例では`transient`を実行した後、`transient_post`を実行します（この実行順は`case_dependencies`の設定に依存しません）。

### 解析ケース間の成果物引き継ぎ（`case_dependencies`）

`case_dependencies`を使用すると、**同じ最適化個体**の先行解析ケースが生成したファイルやディレクトリを、後続ケースの実行前にコピーできます。  
例えば、先行する電磁界解析のメッシュや後処理データを、次の解析ケースで使用する場合に利用します。  

:::info
引継ぎ機能を活用したマルチフィジックス最適化事例は[Showcase](../../showcase/IPM8P48S/pto_multiphysics.md)をご覧ください。
:::

#### 設定例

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

この例では、`transient`の解析が成功した後、その作業ディレクトリにある`rotor_mesh2D.msh`を`transient_post`の作業ディレクトリへコピーしてから`transient_post`を実行します。`rotor_mesh2D.msh`は例示したファイル名です。実際には、先行ケースで生成される成果物に合わせて指定してください。

#### `CaseDependency`の設定項目

| 設定項目 | 型 | 必須・既定値 | 説明 |
| --- | --- | --- | --- |
| `source_case` | `str` | 必須 | 成果物のコピー元となる解析ケース名。 |
| `include` | `list[str]` | `['*']` | コピー対象のファイル・ディレクトリを指定する相対globパターンのリスト。 |
| `mesh_input` | `CaseMeshInput` | `Null` | 引き継いだ成果物をコピー先ケースの解析メッシュとして使用する設定。 |

`case_dependencies`のキー（例：`transient_post`）は**コピー先の解析ケース名**です。コピー元はその内部の`source_case`で指定します。

`include`には複数のパターンを指定できます。

```yaml
case_dependencies:
  transient_post:
    source_case: transient
    include:
      - "*.msh"
      - "post_geom"
```

この場合、コピー元にある`*.msh`に一致するファイルと、`post_geom`に一致する成果物を引き継ぎます。ディレクトリを指定した場合は、その内部のファイルも含めて相対的なディレクトリ構造を維持してコピーします。

`include`を省略すると`["*"]`が適用されます。ただし、意図しないファイルの転送を避けるため、通常は必要な成果物を明示的に指定することを推奨します。

#### 転送メッシュの指定（`mesh_input`）

`mesh_input`を指定すると、`include`でコピーしたファイルをコピー先ケースの**解析メッシュ**として使用します。単に成果物をコピーするだけの場合は省略します。

| 設定項目 | 型 | 必須・既定値 | 説明 |
| --- | --- | --- | --- |
| `artifact` | `str` | 必須 | コピー元ケースの作業ディレクトリを基準とするメッシュ成果物の相対パス。`include`のいずれかのパターンに一致する必要があります。 |
| `format` | `"gmsh" / "nastran_bdf"` | `"gmsh"` | 成果物のメッシュ形式。Gmsh形式は`gmsh`、Nastran BDF形式は`nastran_bdf`を指定します。 |

`artifact`にはファイル名または相対パスを指定します。絶対パス、ドライブ指定、親ディレクトリを参照する`..`、glob文字（`*`、`?`、`[`、`]`）は使用できません。`mesh_input`に指定できる項目は`artifact`と`format`のみです。

コピー先での使用方法は解析種別によって異なります。解析入力ファイル名はコピー先の設定から決まり、`mesh_input`には出力先ファイル名を指定しません。

| コピー先の解析 | `format` | メッシュの扱い |
| --- | --- | --- |
| pyemsol | `gmsh` | 転送されたGmshメッシュを`machine.yaml`の`design_target_filename`に配置して解析します。 |
| eMachineSim 構造静解析 | `gmsh` | 転送されたGmshメッシュをBDFに変換し、入力JSONの`10_1_Input_Files.MESH_FILE`に配置します。`nastran_bdf`ならBDFをそのまま配置します。 |
| eMachineSim 熱解析 | `nastran_bdf` | BDFを変換せず、入力JSONの`mesh.file`に配置します。入力JSONの`mesh.format`も`nastran_bdf`が必要です。 |

転送するメッシュは材料が割り当てられたものを用意してください。転送後にレベルセット・オンオフ・密度による材料割り当ては繰り返しません。

次の例は、電磁界解析から後続のpyemsolケースへGmshメッシュを渡し、さらに熱解析へBDFを渡します。`post_geom`は`transient_post`が生成したBDF成果物です。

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

構造静解析へGmshメッシュを渡す場合は、コピー先を`structural`として次のように指定します。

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

#### 実行順序と制約

- `source_case`とコピー先ケースは、どちらも`case_names`に定義されている必要があります。
- コピー元の`source_case`は、`case_names`内でコピー先より**前**に指定する必要があります。
- 1つのコピー先ケースにつき、指定できる`source_case`は1つです。
- `include`は1つ以上の重複しないパターンを指定します。空文字列、絶対パス、親ディレクトリを参照する`..`を含むパターンは使用できません。
- コピー先ケース固有の入力JSON（`<case_name>.json`）は上書きしません。
- pyemsol, eMachineSimの解析成果物`output.json`はコピーされません。
- コピー元ケースの失敗、指定成果物の不足、不正なパスなどが発生した場合は、後続ケースを実行せず、**当該個体の解析失敗**として扱います。

### 目的関数・制約条件・評価指標（`OptimizationProblemFunction`）

`objectives`、`ineq_constraints`、`eq_constraints`、`other_metrics`の各要素は、共通の`OptimizationProblemFunction`形式で記述します。

| 設定項目 | 型 | 説明 |
| --- | --- | --- |
| `function_name` | `str` | 評価用関数名。 |
| `case_name` | `str \| Null` | 評価用関数の計算に用いる解析ケース名。省略時は最初の解析ケースを使用します。 |
| `kwargs` | `dict[str, Any]` | 評価用関数へ渡すキーワード引数。 |
| `coefficient` | `float` | 結果値にかかる係数（既定値：`1.0`）。 |
| `normalization_const` | `float` | 結果値の正規化に用いる定数（既定値：`1.0`）。 |
| `baseline` | `float` | 結果値に対するベースライン値（既定値：`0.0`）。 |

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

評価用関数の実装方法については[評価用関数実装例](./opt_problem_ex.md)を参照してください。

---
sidebar_position: 7
---

# 境界形状最適化ハンドブック

このページでは、Gmsh の `.geo` から形状テンプレートを作り、`shape_morpher` を設定して境界形状最適化を実行するまでの手順を説明します。  

:::tip[テンプレートを介さないジオメトリ編集]
EMSOptimizerでは汎用の形状最適化実装例として`control_point_boundary`を提供しています。この実装例は`create_shape_template`コマンドにより生成された`original_rotor_shape_template.geo` と `original_rotor_shape_morpher.yaml`を読み込み、あらかじめ配置された制御点に変位量を格納することで形状を作成します。**本ページでは上記コマンド・実装例の使用法について解説しています。**  
一方、ユーザは`machine.yaml` > `shape_source_geometry`に**任意のGEOファイルを指定し、独自の`shape_morpher`実装にて形状を編集することも可能です**。独自実装にあたっては、[shape_morpherインターフェース](../guides/ShapeMorpher/interface.md)および[コアオブジェクトの自作](./user_define.md)をご参照ください。  
:::

## まず既存例を確認する

[Dmodel SynRM の境界形状最適化例](../../showcase/Dmodel/shape_morphing.md)にて紹介している`Dmodel_SynRM_shape_morphing`プロジェクトに設定一式があります。このプロジェクトはロータ外周と2層のフラックスバリア境界を変形する例です。  
プロジェクトの `optimization.yaml`、`machine.yaml`、`optimization_problem.yaml`、元 GEO、recipe、生成済みテンプレート、定義 YAML をセットで確認してください。変位範囲や Physical ID はこの Dmodel SynRM 例の設定です。

## 入力ファイルと役割

| ファイル | 内容 |
| --- | --- |
| 元の `.geo` | 幾何演算後の最終 Curve / Surface を含む基準形状。テンプレート作成の入力です。 |
| recipe YAML | 変更する最終 entity ID、制御点、曲線、材料面と binding を指定します。 |
| `<stem>_shape_template.geo` | recipe から生成する形状テンプレートファイル。`machine.yaml` の `shape_source_geometry` で参照します。 |
| `<stem>_shape_morpher.yaml` | 制御点と可変境界の共通定義。`control_point_boundary`実装例 の `definition_file` 引数で参照します。 |
| `<stem>_shape_template_report.json` | 変換結果、警告、ゼロ変位候補の検証結果。 |

テンプレート GEO と定義 YAML は同じディレクトリに置きます。

## 1. 元 GEO と recipe を準備する

元 GEO で、動かす境界と隣接 Surface の**幾何演算後の最終 entity ID**、端点座標、Physical Surface、後続の GEO 式が参照する変数を確認します。recipe はこの ID を使って最終形状の一部を置き換えます。以下の YAML は説明用の**抜粋**です。単独で実行する設定ではないため、完全な構成は [Dmodel SynRM rotor recipe](https://github.com/satoh471/EMSOptimizer/blob/develop/next/projects/Dmodel_SynRM_shape_morphing/rotor_shape_recipe.yaml) を参照してください。

### 1.1 recipe の全体フォーマット

`rotor_shape_recipe.yaml` の最上位キーは次のとおりです。`version: 3` が必要です。対象がない `control_points`・`curve_bindings`・`bindings` は `[]` にします。

| キー | 必須 | 設定内容 |
| --- | --- | --- |
| `version` | はい | `3`。 |
| `patch_anchor` | いいえ | GEO 内の挿入位置。Dmodel は `Coherence;`。省略時は末尾。 |
| `dimension` | いいえ | 現在は `2D` のみ。省略時も `2D`。 |
| `min_displacement` / `max_displacement` | いいえ | 全可動点の変位範囲の既定値。指定する場合は両方指定。 |
| `control_points` | はい | 手動定義する制御点。primitive のみを使う Dmodel では `[]`。 |
| `variable_curves` | はい | 置き換える最終 Curve。1件以上。 |
| `reference_fills` | いいえ | 固定面と可変境界の間を材料面で埋める設定。 |
| `surfaces` | はい | 再構築する最終 Surface の `key` と `source_id`。2件以上。 |
| `physical_surfaces` | はい | 再構築した Surface と Physical Surface の名前・ID の対応。各 Surface はちょうど1つに属する。 |
| `curve_bindings` / `bindings` | はい | 後続の GEO 式が参照する曲線・面変数への再割当て。不要ならそれぞれ `[]`。 |

`source_id` は元 GEO の最終 entity ID、`key` は recipe 内の識別名、`physical_surfaces.id` は解析に渡す Physical ID です。Dmodel の recipe は冒頭で次のように変位範囲を設定します。

```yaml
version: 3
patch_anchor: Coherence;
min_displacement: -0.001
max_displacement: 0.001
control_points: []
```

### 1.2 可変曲線の記載方法

`variable_curves` では元 Curve の `source_id` を選びます。`primitive` を使う場合のフォーマットは次のとおりです。

| キー | 設定内容 |
| --- | --- |
| `key` / `mode` | 曲線の識別名。`mode` は `replace_shared_boundary` または `replace_external_boundary`。省略時は前者。 |
| `primitive.type` / `representation` | `line` または `circular_arc`。生成形状は `polyline` または `smooth_bezier`。円弧には `center: [x, y]` が必要。 |
| `primitive.divisions` | 曲線を分割する正の整数。 |
| `primitive.endpoint_source_ids` | 元 GEO の両端 Point ID を2個、順番に指定。 |
| `primitive.endpoint_coordinates` | 上記 Point の `[x, y]` を同じ順番で2個指定。GEO からは推定しない。 |
| `primitive.movement` | `direction`（`normal` または `[dx, dy]`）と `movable`。必要なら `normal_sign`、個別の変位範囲を指定。 |
| `primitive.movable_endpoints` | `[始点, 終点]` の真偽値。省略時は両端固定。 |

Dmodel のロータ外周は、元 Curve `1` の円弧を9区間の滑らかな Bezier 曲線にします。`movement` の範囲は recipe 冒頭の既定値を上書きします。

```yaml
variable_curves:
  - source_id: 1
    key: rotor_outer
    primitive:
      type: circular_arc
      representation: smooth_bezier
      divisions: 9
      endpoint_source_ids: [1, 2]
      endpoint_coordinates:
        - [0.0275, 0.0]
        - [0.019445436482630057, 0.019445436482630057]
      movable_endpoints: [true, true]
      movement:
        direction: normal
        normal_sign: -1
        movable: true
        min_displacement: 0.0
        max_displacement: 0.0001
      center: [0.0, 0.0]
```

手動で制御点を置く場合は `control_points` に各点の `name`、`coordinate`、`direction`、`movable` を記述し、元 GEO の端点には `source_id` を指定します。`variable_curves` では4点の `points: [始点, ハンドル1, ハンドル2, 終点]`、または連続する `segments` を指定します。Dmodel は primitive から制御点を生成しており、この手動形式は使っていません。

### 1.3 材料境界ごとの設定例

| ケース | 生成する境界 | Dmodel での対象 |
| --- | --- | --- |
| `replace_shared_boundary` | 両隣の Surface に同じ置換曲線を使う。 | フラックスバリアとロータの共有境界。 |
| `replace_external_boundary` | 片側の Surface の外周 Curve を置き換える。 | 対称領域の端面。 |
| `reference_fills` | 固定 Surface を残し、可変境界との差分を材料面で埋める。 | ロータ外周と固定 airgap の間。 |

#### ケース A: 共有境界を置き換える

Dmodel のフラックスバリア内側では元 Curve `96` を指定します。`mode` を省略すると `replace_shared_boundary` です。両側の Surface が生成曲線を共有します。

```yaml
variable_curves:
  - source_id: 96
    key: barrier0_inner
    primitive:
      type: circular_arc
      representation: smooth_bezier
      divisions: 4
      endpoint_source_ids: [19, 14]
      endpoint_coordinates:
        - [0.015910609683478506, 0.015910609683478506]
        - [0.021396616544239563, 0.012581619001717613]
      movable_endpoints: [true, true]
      movement: {direction: normal, movable: true}
      center: [0.025455844122715714, 0.025455844122715714]
```

#### ケース B: 外周境界を置き換える

Dmodel の対称端面では元 Curve `600005` を1本の直線として再構築します。`movement.movable: false` は曲線内部に新しい可動変数を割り当てない指定です。共有する端点は、別の可変曲線から生成された制御点に従って動きます。

```yaml
variable_curves:
  - source_id: 600005
    key: barrier1_sector
    mode: replace_external_boundary
    primitive:
      type: line
      representation: polyline
      divisions: 1
      endpoint_source_ids: [27, 28]
      endpoint_coordinates:
        - [0.013788582233137678, 0.013788582233137678]
        - [0.011313708498984762, 0.011313708498984762]
      movement: {direction: normal, movable: false}
```

#### ケース C: 固定面との間を材料で埋める

Dmodel は前述の Curve `1` を変形し、`special_airgap` を固定参照として残します。`source_curves` には変形した Curve ID を向き付きで指定し、`fill.physical_surface` には充填先の Physical Surface 名を指定します。`mesh_nodes` は曲線列全体の節点数です。`connector_snap_distance` 以下の端点移動は元 Point にスナップして接続辺を省きます。単位は GEO と同じ m です。

```yaml
reference_fills:
  - source_curves: [1]
    fixed_surface: special_airgap
    connector_snap_distance: 1.0e-5
    fill:
      key: outer_airgap_fill
      physical_surface: hole_0
      mesh_nodes: 200
```

この例の `rotor_outer` は Curve `1`、`special_airgap` は下記の Surface `26`、`hole_0` は Physical Surface 名です。`fill.key` は新しい充填 Surface の識別名で、既存の `surfaces` に重複登録しません。固定面との差分を計算するため、元 GEO は OpenCASCADE kernel を使用します。

### 1.4 Surface・材料 ID・GEO 変数を結び直す

曲線を置き換えた後は、元の最終 Surface ID を `surfaces` に列挙し、再構築後の Surface を `physical_surfaces` に割り当てます。Dmodel の次の抜粋では `source_id: 8` は元 Surface、`id: 20` はロータの Physical ID です。`bindings` は後続の GEO 式が使う `s_rotor` や `list_holes` を新しい Surface に結び直します。

```yaml
surfaces:
  - {key: rotor, source_id: 8}
  - {key: special_airgap, source_id: 26}
  - {key: hole_0, source_id: 102}
  - {key: hole_1, source_id: 600007}
physical_surfaces:
  - {name: rotor, id: 20, surfaces: [rotor]}
  - {name: special_airgap, id: 90, surfaces: [special_airgap]}
  - {name: hole_0, id: 600000, surfaces: [hole_0]}
  - {name: hole_1, id: 600100, surfaces: [hole_1]}
curve_bindings: []
bindings:
  - {name: s_rotor, kind: scalar, surfaces: [rotor]}
  - {name: s_special, kind: scalar, surfaces: [special_airgap]}
  - {name: list_holes, kind: array, surfaces: [hole_0, hole_1]}
```

`outer_airgap_fill` は `hole_0` の Physical Surface に自動追加されます。解析入力と `machine.yaml` の `physical_id_to_name` について、解析に使う材料の ID と名前を照合してください。元 Curve を参照する GEO 変数がある場合は `curve_bindings` で `name`、`source_id`、必要に応じて `target: source` または `replacement` を指定します。

recipe 全体を確認したら、次のテンプレート作成へ進みます。現行対象は最終 entity ID を指定できる単一閉ループの 2D Surface です。穴や複数ループの Surface、任意 CAD の自動解釈、rotor と stator の同一候補での同時変形は対象外です。

## 2. テンプレートを作成する

`--output-dir` には既存のディレクトリを指定します。次のコマンドは元 GEO を変更せず、前述の3成果物を出力します。

```powershell
python emsopt.py create_shape_template <source.geo> --recipe <recipe.yaml> --output-dir <study-directory> --validate-with-gmsh
```

`--validate-with-gmsh` はゼロ変位の候補を Gmsh でメッシュ化して検査します。実行には `GMSH_EXE_PATH` に Gmsh 実行ファイルを設定してください。このオプションを省略した場合も、生成された定義とゼロ変位候補の内部検証は行われます。

デフォルトでは既存の出力ファイルを上書きしません。`--overwrite`オプションによって上書きを強制します。recipe に全可動点の `min_displacement` / `max_displacement` があり、出力先に `optimization.yaml` がある場合は、生成時に `optimizer.kwargs.bounds` も自動設定します（既存の bounds を置き換えるには `--overwrite` を設定します）。他の変数を持つコンポーネントと併用するときは、全変数分の bounds を手動で設定してください。

## 3. study を設定する

既存の `optimization.yaml` に、次の項目を設定します。以下は項目の対応を示す抜粋です。`optimizer.kwargs.bounds` の要素数と順序は、生成された定義 YAML の可動点に合わせてください（可動点の変位をレシピで指定した場合は、テンプレート生成時にboundsは自動設定されます）。

```yaml
evaluator:
  name: pyemsol_shape_evaluator
optimizer:
  name: cmaes
  kwargs:
    bounds:  # 全設計変数の下限・上限を、変数順に指定
      - [0.0, 0.0001]
shape_morpher:
  name: control_point_boundary
  kwargs:
    definition_file: original_rotor_shape_morpher.yaml
```

v0.7.1現在、`shape_morpher` を `ems_shape_builder` と併用する場合、後者の引数に `regenerate_mesh: false` の設定が必要です。すなわち、builder は形状を変更せず、非形状パラメータを更新するものに限ります。

`machine.yaml` ではテンプレートと設計対象を指定します。`shape_source_geometry` は候補 GEO の出力名ではなく、入力テンプレート名です。

```yaml
analysis_dimension: 2D
design_target: rotor  # Dmodel SynRM ではロータを変形
shape_source_geometry: original_rotor_shape_template.geo
```

`machine.yaml` に `ems_project_filepath` がある場合、EMSOptmizerではeMotorSolutionのGEOインポート経路を使用します。これにより、eMotorSolutionがrotorとstator、スライドメッシュを合わせたメッシュペアを生成します。  
eMotorSolution project がない場合は、候補 GEO を Gmsh CLI で直接メッシュ化します。どちらも現行 morpher の対象は 2D です。  
いずれの場合も、環境変数`GMSH_EXE_PATH`にgmshの実行ファイルへのパス指定が必要です。

## 4. 実行前に検証する

```powershell
python emsopt.py validate <project> --study-name <study>
python emsopt.py validate_mesh <project> --study-name <study>
```

`validate` では設定ファイルのスキーマと、参照する定義 YAML のパス・存在を確認します。  
`validate_mesh` は基準メッシュと `machine.yaml` の材料 ID 設定を調べます。eMotorSolution project を指定した study では、元 project の `Mesh/stator.msh` と `Mesh/rotor.msh` を対象にします。  

加えて、実行前に以下の項目をチェックしてください。
- `shape_template_report.json` に意図しない警告や検証失敗がない。
- 可動点の順序・数と `optimizer.kwargs.bounds` が一致し、許容変位で材料面が反転・交差しない。
- `optimization_problem.yaml` の `case_names`、目的・制約と、各解析ケースの入力 JSON が対象メッシュに合う。
- eMotorSolution を使う場合、元 project の JSON、解析ケースフォルダ、stator/rotor メッシュペア、`GMSH_EXE_PATH` が揃っている。

## 5. 最適化と結果確認

検証後、計算条件と出力先を確認してから実行します。

```powershell
python emsopt.py run <project> --study-name <study>
python emsopt.py check <project> --study-name <study> --run-id <run_id>
```

形状生成時の失敗理由には、`shape_morphing_invalid:...`（候補形状の検証失敗）、`shape_mesh_generation_failed:...`（直接 Gmsh 経路）、`shape_imported_geo_*`（Imported GEO の前提、登録、メッシュ生成、成果物検証など）が含まれます。失敗時は該当候補の理由と Gmsh / eMotorSolution のログを確認し、元 GEO の entity ID、可動方向、bounds、Physical Surface、メッシュサイズを順に点検してください。

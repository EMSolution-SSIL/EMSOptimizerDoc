---
sidebar_position: 2
---

# IPM8P48Sマルチフィジックス最適化
ここでは`IPM8P48S_pto_multiphysics`プロジェクトの内容について紹介します。  
このプロジェクトでは`IPM8P48S_pto`をベースに入力電流120Armsを想定し、IPM8P48Sモデルの発熱および減磁を考慮した構造最適化を行います。
:::info
本プロジェクトの最適化の実施にはeMotorSolution APIが必要です。
:::

## 最適化概要
v0.7.0より、周辺解析ツールeMachineSimとの連携が可能になりました。  
`IPM8P48S_pto_multiphysics`プロジェクトは`IPM8P48S_pto`に以下の制約を加えた最適化事例です。
- 最大ミーゼス応力制約250MPa@15000rpm  
- 永久磁石の仮想的な減磁体積率が5%以下（非減磁率が95%以上）  
減磁率の計算においては、永久磁石の温度に比例する仮想的なクニック点を導入して判定を行います。

### プロジェクト構成
`IPM8P48S_pto_multiphysics`は以下のプロジェクト構成となっています。  
eMachineSim用の入力ファイルはpyemsol（電磁界解析）用と同様、プロジェクト配下の同名フォルダ内に格納します。解析条件は入力ファイルにて定義します。詳細はeMachineSimのドキュメントをご覧ください。  
```txt
IPM8P48S_pto_structural/
├── transient/
│    └── transient.json  # 磁界解析用pyemsol入力ファイル
├── transient_post/
│    └── transient_post.json  # 鉄損ポスト処理用pyemsol入力ファイル
├── thermal/
│    └── thermal.json  # 熱解析用eMachineSim入力ファイル
├── transient_demag/
│    └── transient_demag.json  # 減磁判定用pyemsol入力ファイル
├── structural/
│    └── structural.json  # 応力解析用eMachineSim入力ファイル
├── IPM8P48S.json  # eMotorSolutionプロジェクトファイル
├── machine.yaml
├── optimization_problem.yaml
└── optimization.yaml
```

### optimization_problem.yaml
本プロジェクトの解析の流れは以下の通りです。  
![IPM8P48S PTO MP解析フロー](/img/IPM8P48S_multiphysics_flow.png)

`optimization_problem.yaml`の主要部分は以下の通りです。  
- 前提として、最適化中の解析は`case_names`を上から順に実行します。  
- まず、`transient`によって電気角一周期分の解析を行い、平均トルクとトルクリプルを算出します。  
- `case_dependencies`の設定により、`transient`の結果を`transient_post`に引き渡します。このとき、メッシュデータは`transient`のものを流用するため、`mesh_input`を設定します。  
- `transient_post`では、pyemsolのポスト解析機能を利用し、電気角一周期分の解析結果から鉄損を計算します。pyemsolからは鉄損による発熱データを含むbdfメッシュデータが`post_geom`という名前で出力される設定です。このデータを`thermal`に引き渡しています。  
  - ここでは簡単のため、永久磁石渦電流は解析せず、フルモデル換算で5Wの発熱を永久磁石に均等に与える設定です。
- `post_geom`を入力とする熱解析が`thermal`ケースにて実行されます。後述する`analysis_conditioner`によって、永久磁石の最大温度が`magnet_max_temperature.json`という名前で出力されます。  
- 最後に、`transient_demag`では減磁耐性の観点から最悪条件（負の最大d軸電流）を与えたときの電気角一周期分の解析を行います。後述する`analysis_conditioner`によって永久磁石の温度に比例する仮想的なクニック点をpyemsolのinputに設定し、解析を行うことで減磁率を得ます。  
- `structural`は上記4ケースとは独立して構造解析を行います。メッシュデータは`transient`のものを流用する設定です。  
```yaml
case_names:
  - transient
  - transient_post
  - thermal
  - transient_demag
  - structural

case_dependencies:
  transient_post:
    source_case: transient
    mesh_input:
      artifact: rotor_mesh2D.msh  # transient時に生成された寸法・トポロジーを使用
      format: gmsh
  thermal:
    source_case: transient_post
    include:
      - rotor_mesh2D.msh
      - pre_geom2D.msh
      - post_geom  # 発熱量を含むメッシュデータ
    mesh_input:
      artifact: post_geom
      format: nastran_bdf
  transient_demag:
    source_case: thermal
    include:
      - rotor_mesh2D.msh
      - pre_geom2D.msh
      - magnet_max_temperature.json  # 永久磁石の最大温度
    mesh_input:
      artifact: rotor_mesh2D.msh
      format: gmsh
  structural:
    source_case: transient
    include:
      - rotor_mesh2D.msh
    mesh_input:
      artifact: rotor_mesh2D.msh  # transient時に生成された寸法・トポロジーを使用
      format: gmsh

objectives:
  - function_name: torque_ripple_percentage
    case_name: transient
    kwargs:
      torque_scale: 8.0

ineq_constraints:
  - function_name: average_torque
    case_name: transient
    kwargs:
      torque_scale: 8.0
    coefficient: -1
    baseline: 160  # 入力電流が120Armsのため、それに見合った最低トルク値を設定
  - function_name: von_mises_stress
    case_name: structural
    kwargs:
      prohibit_seperated: True
    normalization_const: 250e6
    baseline: 250e6
  - function_name: minimum_non_demagnetized_volume_ratio
    case_name: transient_demag
    coefficient: -1
    baseline: 0.95

eq_constraints:
  - function_name: num_connected_components
    case_name: transient
    kwargs:
      physical_tag: 20
    baseline: 1
```

### optimization.yaml
`optimization.yaml`の主要部分は以下の通りです。 
主な変更点は`analysis_conditioner`の[thermal_permeance_conditioner](../../docs/guides/AnalysisConditioner/thermal_permeance_conditioner.md)です。詳細はリンク先のドキュメントをご覧ください。  
ここでは最大温度を`200.0`\[℃\]と仮定し、常温から200.0℃までクニック点相当のパーミアンス係数が線形に増加するという仮想的な温度依存性を表現しています。  
```yaml
# optimization dependencies
evaluator:
  name: pyemsol_shape_evaluator
optimizer:
  name: cmaes
  kwargs:
    seed: 42
    bounds: [[40, 45], [1.5, 2.5], [1.0, 2.0], [11, 13], [20, 22],
             [16, 20], [1.0, 2.0], [0.5, 1.5], [4.0, 6.0], [0.0, 1.0]]
level_set_function:
  name: ngnet_mixture
  kwargs:
    sigma: 0.001
    design_region: [[0.0782, 0.0802], [0, 22.5]]
    coordinate: Polar
    boundary_r: 0.0782
    inversed: True
ems_shape_builder:
  name: HoleMagnet55
analysis_conditioner:
  name: thermal_permeance_conditioner
  kwargs:
    full_scale_temperature: 200.0
```

## 最適化の実施例
100イテレーション最適化完了後のGUIを以下に示します。最適化はある程度まで収束し、主目的であるトルクリプルが徐々に減少していることが分かります。  
制約条件は開始数世代の間に達成されています。  
![IPM8P48S PTO MP結果](/img/IPM8P48S_multiphysics_check.png)

最適形状の回転子温度分布を図に示します（単位：℃）。また、参考までにオリジナルIPM8P48S形状の同条件下における温度分布を示します。  
最適形状では回転子全体の温度低下が見られました。なお、ポスト解析による鉄損の値は、
- 最適形状：28.7W  
- オリジナル：36.3W  

と、最適形状の方が低い値を示しました。  

最適化結果は磁束高調波の減少や、形状そのものの変化による温度伝達の変化など、複数の事象によって影響されていると考えられます。  
減磁制約に関しては、永久磁石が厚くなることにより、そもそも減磁しにくい形状に進化していると考えられます。  
![IPM8P48S PTO MP結果 温度分布](/img/IPM8P48S_multiphysics_thermal.png)
![IPM8P48S PTO MP結果 参考温度分布](/img/IPM8P48S_multiphysics_thermal_ref.png)
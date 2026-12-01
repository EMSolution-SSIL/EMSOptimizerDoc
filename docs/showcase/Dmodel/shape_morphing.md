---
sidebar_position: 8
---

# Dmodel同期リラクタンスモータ最適化例（境界形状最適化）
ここでは，`Dmodel_SynRM_shape_morphing`プロジェクトの内容について紹介します。  
同期リラクタンスモータ（SynRM）のフラックスバリア形状およびロータ外周を境界形状最適化によって設計します。  

## ベースメッシュについて
`Dmodel_SynRM_shape_morphing`では，下図のように2層フラックスバリアを有するロータを初期形状として，その材料境界（フラックスバリア形状およびロータ外周）を最適化します。

![Dmodel SynRM example](/img/Dmodel_SynRM_gradient_ls_ex.png)

プロジェクトには eMotorSolution の `Dmodel.json`、解析ケース `transient/transient.json`、および `Mesh/` 内のステータ・ロータと各 airgap の GEO / MSH が含まれます。形状最適化ではロータの候補 GEO を生成し、eMotorSolution の GEO インポート機能を経由してスライドメッシュ・基準ステータと組み合わせ、最終的な解析用メッシュを作ります。  

## 形状の表現（`rotor_shape_recipe.yaml`）

この例の設計変数は境界上の制御点の変位です。`original_rotor.geo` を元形状とし、`rotor_shape_recipe.yaml` に Curve / Surface ID、置き換える曲線、材料面との接続を記述しています。`original_rotor_shape_template.geo` と `original_rotor_shape_morpher.yaml` は、この recipe から`create_shape_template`コマンドにより生成された最適化用入力です。  
形状生成の詳細に関しては[発展的なトピック > 境界形状最適化ハンドブック](../../docs/advanced/shape_morphing.md)に実例付きの解説があります。ご参照ください。  

生成済み定義では、移動方向が元曲線の法線方向に設定された制御点が34個あり、1点につき1個の変位変数を使います。先頭10変数はロータ外周、残り24変数はフラックスバリアに対応します。各変数は制御点に設定された方向への物理変位で、単位は元 GEO と同じ m です。

## machine.yaml（`Dmodel_SynRM_shape_morphing`プロジェクト）

設計対象はロータで、解析次元は2Dです。`shape_source_geometry` は候補の元となるGEO テンプレートを、`ems_project_filepath` は eMotorSolution プロジェクトを指定します。

```yaml
analysis_dimension: 2D
design_target: rotor
shape_source_geometry: original_rotor_shape_template.geo
ems_project_filepath: projects/Dmodel_SynRM_shape_morphing/Dmodel.json
```

モデルは `Polar` 座標系で、45°の対称領域を使用します。`num_rotate: 0` で追加の回転コピーは指定しません。`target_ids_and_onoff: {}` であり、この例ではレベルセット関数による材料 on/off を使いません。`physical_id_to_name` にはロータ `20`、軸 `30`、airgap `40`、2つの空気穴 `600000` / `600100` を定義しています。

## optimization.yaml（`Dmodel_SynRM_shape_morphing`プロジェクト）

評価器は `pyemsol_shape_evaluator`、単目的 optimizer は `cmaes`、境界形状を作る core object は `control_point_boundary` です。morpher は生成済み定義 YAML を参照します。

```yaml
evaluator:
  name: pyemsol_shape_evaluator
optimizer:
  name: cmaes
  kwargs:
    seed: 42
shape_morpher:
  name: control_point_boundary
  kwargs:
    definition_file: original_rotor_shape_morpher.yaml
```

`optimizer.kwargs.bounds` には制御点順に34組の上下限を設定しています。ロータ外周の制御点変位にあたる先頭10変数は `[0.0, 0.0001]` m、フラックスバリアの制御点にあたる残り24変数は `[-0.001, 0.001]` m です。  
ロータ外周ではスライド境界面に制御点が飛び出さないよう、片側にのみ変位する設定にします。

## 最適化の実施例
今回は200イテレーションの最適化としました（目標トルク0.5Nmへの二乗和最小化の単目的最適化）。  
下図は200イテレーションの形状の進化過程です（各イテレーションの最良形状をアニメーション化）。フラックスバリア境界が自由変形しつつ、特に2層目（大きい方）のフラックスバリアが特徴的な広がりを見せています。  
また、わずかではありますがロータ外周に凹みが生じていることが分かります。  
![Dmodel境界形状最適化履歴](/img/Dmodel_SynRM_shape_morphing_best_individuals.gif)

200イテレーション最適化完了後のGUIを以下に示します。最適化が概ね収束している様子が分かります。  

![Dmodel境界形状最適化履歴](/img/Dmodel_SynRM_shape_morphing_check.png)

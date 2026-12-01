---
sidebar_position: 3
---

# thermal_permeance_conditioner
[マルチフィジックス最適化](../../../showcase/IPM8P48S/pto_multiphysics.md)用の仮想的なクニック点設定。

## 概要
以下の式によって仮想的なクニック点相当パーミアンス係数を設定します。  
`maximum_check_permeance` * (maximum_temperature - reference_temperature) / (full_scale_temperature - reference_temperature)  
:::info
本機能を有効化するには、EMSolution(pyemsol)側の入力jsonファイルにおいて、  
- "11_Print_Output" > "CHECK_PERMEANCE" を `1` に設定
- 対象となる永久磁石プロパティに対して、"17_Field_Source" > 対象の"MAGNET" > "data" > "CHECK_PERMEANCE" を任意の値に設定  
する必要があります。設定の詳細はEMSolutionのドキュメントを参照してください。  
本機能を活用した減磁解析については[マルチフィジックス最適化](../../../showcase/IPM8P48S/pto_multiphysics.md)事例を参照してください。
:::

## 設定可能なキーワード引数一覧
`full_scale_temperature`: 最大温度を想定した参照温度値。  
`source_case`: 熱解析ケース名。デフォルト値は`thermal`。  
`target_case`: クニック点設定を行うターゲットケース名。デフォルト値は`transient_demag`。  
`magnet_property_ids`: 対象とする永久磁石プロパティID。デフォルト値は`[50000, 50001]`。  
`reference_temperature`: 常温を想定した参照温度値。デフォルト値は`25.0`。  
`maximum_check_permeance`: `full_scale_temperature`におけるクニック点相当パーミアンス係数。`2.0`。  
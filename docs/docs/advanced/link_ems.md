---
sidebar_position: 2
---

# eMotorSolutionとの連携
ここでは、モータ設計およびシミュレーションツール「eMotorSolution」との機能連携について説明します。

## 連携の有効化
eMotorSolutionとの連携を有効化するには、**eMotorSolution APIをpython環境にセットアップしたうえで、以下の設定を行います**。
- `machine.yaml` > `ems_project_filepath`に連携したいeMotorSolutionプロジェクトファイル（json）のパスを設定する。
- 環境変数`GMSH_EXE_PATH`にメッシュ生成ツールgmsh\[14\]の実行ファイルのパスを設定する。
:::info
eMotorSolution APIのセットアップについては[インストールガイド](../intro.md)ページを参照してください。
:::
:::info
eMotorSolution APIはデフォルトのメッシュ生成ツールとしてgmshを外部呼出しします。連携時はgmshの実行ファイルをダウンロードし、環境変数`GMSH_EXE_PATH`に実行ファイルへのパスの設定を行ってください。
:::

## 機能一覧
### 寸法最適化
eMotorSolutionと連携時、**コアオブジェクト`ems_shape_builder`による寸法・パラメータ最適化が実施可能です**。
:::info
寸法最適化の設定方法については[基本の使い方 > EMSOptimizerのコンセプト](../getting-started/core_concepts.md)ページ、[ユーザガイド > 最適化の設定](../guides/optimization_config.md)ページ、ユーザガイド > eMotorSolution Shape Builderセクションなどを参照してください。  
寸法最適化の実施例は[Showcase](../../showcase/IPM8P48S/pto.md)をご覧ください。
:::

また、eMotorSolution連携時、かつ、`optimization.yaml` > `ems_shape_builder` > `regenerate_mesh: True`のときはeMotorSolution API経由でメッシュが動的に生成されます（したがって、EMSOptimizerプロジェクトフォルダにメッシュファイルは不要となります）。

### shape_morpher（境界形状最適化）との併用
`shape_morpher`を設定することで、モータの境界形状最適化を実行することが可能です。  
このとき、変形したジオメトリファイルはeMotorSolutionにimportされ、そのままメッシュ生成まで自動実行されます。  
:::info `ems_shape_builder`と`shape_morpher`の併用時の制約
v0.7.1時点、`ems_shape_builder` > `regenerate_mesh`が`False`（メッシュの再生成を伴わない場合）のみ、`ems_shape_builder`と`shape_morpher`の同時設定が可能です。
:::

### Analysis Case Control
eMotorSolutionと連携時は形状解析時、連携先プロジェクトの解析ケースフォルダを参照します。したがって、EMSOptimizerプロジェクトフォルダに解析ケースフォルダは不要となります。
:::info
連携時はeMotorSolutionプロジェクトに解析ケースが正しく設定されている必要があります。  
また、解析ケース名は未連携時と同じく、`optimization_problem.yaml` > `case_names`に正しく設定してください。
:::

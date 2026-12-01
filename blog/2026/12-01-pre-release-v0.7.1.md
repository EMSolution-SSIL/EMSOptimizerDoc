---
slug: pre-release-v0.7.1
title: Pre-Release V0.7.1
authors: [SSIL]
tags: [change_log]
---

v0.7.1のプレリリース情報です。

{/* truncate */}

## v0.7.1 プレリリース情報
v0.7.1のリリース準備に伴い，ドキュメントを更新しました。  
主要な更新内容は以下の通り。近日正式リリース予定です。  

### 新規機能関連
- [ケース間のデータ受け渡し](/docs/0.7.1/docs/guides/optimization_problem_config)
    - optimization_problem.yaml の case_dependencies により、先行解析で生成したメッシュやファイルを後段解析へ引き継げます。
    - pyemsol post_processingや、eMachineSimケースへのデータ受け渡しに利用できます。
- [analysis_conditionerインターフェース](/docs/0.7.1/docs/guides/AnalysisConditioner/interface)を更新しました（後方互換性有）。
- eMachineSimとの連携強化：熱解析
    - 電気機器周辺解析用ツールeMachineSimを使用した熱解析に対応しました。
- 境界形状最適化機能の追加
    - 主要な使い方は[境界形状最適化ハンドブック](/docs/0.7.1/docs/advanced/shape_morphing)をご覧ください。

### 主要な更新・追加
- [コマンド](/docs/0.7.1/docs/guides/commands)の追加
- 各種コンフィグの更新
- [AIを活用したコンフィグ設定](/docs/0.7.1/docs/advanced/ai_usage)の拡充

### Showcase関連
- [IPM8P48S マルチフィジックス最適化](/docs/0.7.1/showcase/IPM8P48S/pto_multiphysics)の追加
- [Dmodel同期リラクタンスモータ最適化例（境界形状最適化）](/docs/0.7.1/showcase/Dmodel/shape_morphing)の追加

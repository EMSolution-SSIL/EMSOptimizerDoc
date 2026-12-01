---
sidebar_position: 2
---

# control_point_boundary
汎用の2次元境界形状最適化クラスです。

## 概要
`create_shape_template`コマンドによって作成された制御点定義ファイルを読み込み、変位量を設定する実装例です。v0.7.1現在、`.geo`形式のみサポートしています。  
詳細は[発展的なトピック > 境界形状最適化](../../advanced/shape_morphing.md)をご覧ください。  

## 設定可能なキーワード引数一覧
- `definition_file: str` ... 制御点定義ファイル名。  
- `samples_per_curve: int` ... `create_shape_template`コマンドが作成した3次元ベジエ曲線に対する検証用サンプリング点数。デフォルト値は`33`。

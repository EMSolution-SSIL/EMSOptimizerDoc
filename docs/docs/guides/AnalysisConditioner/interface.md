---
sidebar_position: 1
---

# インターフェース

Analysis Conditionerは、解析ケースの入力条件を変更するためのコンポーネントです。解析前の入力JSONの変更に加え、**解析成功後の後処理（post-processing）**にも対応しています。

インターフェース（`AnalysisConditionerInterface`）は、`emsopt_engine.interface.analysis_conditioner_interface`からimportできます。

## インターフェース定義

```py
from abc import ABC, abstractmethod

import numpy as np


class AnalysisConditionerInterface(ABC):
    """Analysis conditioner interface"""

    @abstractmethod
    def get_variable_dimension(self) -> int:
        """Return the number of design variables managed by this conditioner."""

    @abstractmethod
    def condition_analysis_case(
        self, parameters: np.ndarray, input_json: dict, case_name: str
    ) -> dict:
        """Modify and return the input JSON before analysis."""

    def condition_analysis_case_with_working_dir(
        self,
        parameters: np.ndarray,
        input_json: dict,
        case_name: str,
        *,
        working_dir: str,
    ) -> dict:
        """Modify input JSON with access to the current case working directory."""
        return self.condition_analysis_case(parameters, input_json, case_name)

    def postprocess_analysis_case(self, case_name: str, *, working_dir: str) -> None:
        """Run post-processing after a successfully completed analysis case."""
```

## 各メソッド

| メソッド | 実行タイミング | 説明 |
|---|---|---|
| `get_variable_dimension()` | 設定・初期化時 | Conditionerが使用する設計変数の次元数を返します。設計変数を使用しない場合は`0`を返します。 |
| `condition_analysis_case(parameters, input_json, case_name)` | 解析前 | 従来の入力JSON変更用メソッドです。**実装必須**です。変更後の`input_json`を返り値とします。 |
| `condition_analysis_case_with_working_dir(parameters, input_json, case_name, *, working_dir)` | 解析前 | 現在の解析ケースの作業ディレクトリを参照しながら、入力JSONを変更できます。実装は任意です。 |
| `postprocess_analysis_case(case_name, *, working_dir)` | **解析成功後** | 解析結果を読み込み、集計・変換した成果物を保存するなどの後処理を実行できます。実装は任意です。 |

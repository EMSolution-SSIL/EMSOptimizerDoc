---
sidebar_position: 1
---

# Interface
Analysis Conditioner changes the input conditions of an analysis case. In addition to modifying input JSON before analysis, it supports **post-processing after a successful analysis**.

The interface (`AnalysisConditionerInterface`) can be imported from `emsopt_engine.interface.analysis_conditioner_interface`.

## Interface definition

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

## Methods

| Method | When called | Description |
|---|---|---|
| `get_variable_dimension()` | During configuration and initialization | Returns the number of design variables used by the conditioner. Returns `0` if it uses none. |
| `condition_analysis_case(parameters, input_json, case_name)` | Before analysis | Changes the input JSON and returns the modified `input_json`. **Implementation required.** |
| `condition_analysis_case_with_working_dir(parameters, input_json, case_name, *, working_dir)` | Before analysis | Can modify input JSON while accessing the current analysis case working directory. Optional to implement. |
| `postprocess_analysis_case(case_name, *, working_dir)` | **After successful analysis** | Can read analysis results and save aggregated or converted artifacts. Optional to implement. |

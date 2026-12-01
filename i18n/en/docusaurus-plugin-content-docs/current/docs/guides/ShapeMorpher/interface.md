---
sidebar_position: 1
---

# Interface
The ShapeMorpher interface (`ShapeMorpherInterface`) is defined below.  
It can be imported from `emsopt_engine.interface.shape_morpher_interface`.  

```py
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

import numpy as np

GeometryFormat = Literal["gmsh_geo"]
GeometryDimension = Literal["2D", "3D"]


# ジオメトリ用 補助クラス群
@dataclass(frozen=True)
class GeometrySource:
    """Input geometry used as the source for shape morphing.

    Attributes:
        path (Path): Path to the source geometry file.
        format (GeometryFormat): Format of the source geometry.
        dimension (GeometryDimension): Spatial dimension of the source geometry.
    """

    path: Path
    format: GeometryFormat
    dimension: GeometryDimension


@dataclass(frozen=True)
class GeometryArtifact:
    """Geometry file generated for a morphed candidate.

    Attributes:
        path (Path): Path to the generated geometry file.
        format (GeometryFormat): Format of the generated geometry.
        dimension (GeometryDimension): Spatial dimension of the geometry.
    """

    path: Path
    format: GeometryFormat
    dimension: GeometryDimension


@dataclass(frozen=True)
class ShapeMorphingResult:
    """Outcome of a shape morphing attempt.

    Attributes:
        geometry (GeometryArtifact | None): Generated geometry when valid, otherwise None.
        is_valid (bool): Whether the candidate geometry is valid.
        failure_reason (str | None): Reason for an invalid result, if any.
        metrics (dict[str, float]): Numeric measurements of the candidate.
        metadata (dict[str, Any]): Additional JSON-compatible candidate data.
    """

    geometry: GeometryArtifact | None
    is_valid: bool
    failure_reason: str | None = None
    metrics: dict[str, float] = field(default_factory=dict)
    metadata: dict[str, Any] = field(default_factory=dict)


# shape_morpherインターフェース
class ShapeMorpherInterface(ABC):
    """Contract for generating candidate geometry from design variables."""

    @abstractmethod
    def get_variable_dimension(self) -> int:
        """Return the number of shape design variables.

        Returns:
            int: Number of values expected in the parameter vector.
        """

    @abstractmethod
    def morph(
        self,
        parameters: np.ndarray,
        source: GeometrySource,
        output_dir: Path,
    ) -> ShapeMorphingResult:
        """Create a complete candidate geometry without modifying the source.

        Args:
            parameters (np.ndarray): One-dimensional vector of shape design variables.
            source (GeometrySource): Geometry to use as the morphing source.
            output_dir (Path): Directory for the generated candidate geometry.

        Returns:
            ShapeMorphingResult: Generated geometry and validity information.
        """
```

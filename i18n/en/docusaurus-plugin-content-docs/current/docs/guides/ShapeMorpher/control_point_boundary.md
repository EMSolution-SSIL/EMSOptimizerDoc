---
sidebar_position: 2
---

# control_point_boundary
A general-purpose class for 2D shape optimization.

## Overview
This implementation reads a control-point definition file created by the `create_shape_template` command and applies displacements. As of v0.7.1, it supports only the `.geo` format.  
For details, see [Advanced Topics > Shape Optimization Handbook](../../advanced/shape_morphing.md).  

## Configurable keyword arguments
- `definition_file: str` ... Name of the control-point definition file.  
- `samples_per_curve: int` ... Number of sampling points used to validate cubic Bézier curves created by `create_shape_template`. The default is `33`.

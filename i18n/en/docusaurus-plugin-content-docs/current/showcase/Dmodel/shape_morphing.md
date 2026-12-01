---
sidebar_position: 8
---

# Dmodel synchronous reluctance motor optimization example (shape optimization)
This page introduces the `Dmodel_SynRM_shape_morphing` project.  
Shape optimization is used to design the flux barriers and rotor outer edge of a synchronous reluctance motor (SynRM).  

## Base mesh
`Dmodel_SynRM_shape_morphing` starts with a rotor that has two flux-barrier layers, as shown below, and optimizes its material boundaries: the flux barriers and rotor outer edge.

![Dmodel SynRM example](/img/Dmodel_SynRM_gradient_ls_ex.png)

The project contains the eMotorSolution `Dmodel.json`, the `transient/transient.json` analysis case, and stator, rotor, and airgap GEO / MSH files in `Mesh/`. Shape optimization generates a candidate rotor GEO, then uses eMotorSolution's GEO import feature to combine it with the sliding mesh and reference stator to produce the final analysis mesh.  

## Shape representation (`rotor_shape_recipe.yaml`)

The design variables in this example are displacements of control points on the boundaries. `original_rotor.geo` is the source geometry; `rotor_shape_recipe.yaml` defines Curve / Surface IDs, replacement curves, and connections to material surfaces. `original_rotor_shape_template.geo` and `original_rotor_shape_morpher.yaml` are optimization inputs generated from the recipe by `create_shape_template`.  
For shape-generation details and examples, see [Advanced Topics > Shape Optimization Handbook](../../docs/advanced/shape_morphing.md).  

The generated definition has 34 control points whose movement directions follow the normals of the original curves. Each point has one displacement variable. The first 10 variables control the rotor outer edge and the remaining 24 control the flux barriers. Each variable is a physical displacement in its control point's direction, measured in meters as in the source GEO.

## machine.yaml (`Dmodel_SynRM_shape_morphing` project)

The rotor is the design target, and the analysis is 2D. `shape_source_geometry` specifies the source GEO template for candidates; `ems_project_filepath` specifies the eMotorSolution project.

```yaml
analysis_dimension: 2D
design_target: rotor
shape_source_geometry: original_rotor_shape_template.geo
ems_project_filepath: projects/Dmodel_SynRM_shape_morphing/Dmodel.json
```


The model uses `Polar` coordinates and a 45° symmetric region. `num_rotate: 0` specifies no additional rotated copies. `target_ids_and_onoff: {}` means this example does not use level-set material on/off. `physical_id_to_name` defines rotor `20`, shaft `30`, airgap `40`, and two air holes `600000` / `600100`.

## optimization.yaml (`Dmodel_SynRM_shape_morphing` project)

The evaluator is `pyemsol_shape_evaluator`, the single-objective optimizer is `cmaes`, and `control_point_boundary` is the core object that creates the boundary shape. The morpher references the generated definition YAML.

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


`optimizer.kwargs.bounds` contains 34 lower/upper bound pairs in control-point order. The first 10 variables, for rotor outer-edge control-point displacements, use `[0.0, 0.0001]` m. The remaining 24, for flux-barrier control points, use `[-0.001, 0.001]` m.  
The rotor outer edge is allowed to move in one direction only, so its control points cannot move beyond the sliding boundary.

## Optimization example

The example runs for 200 iterations as a single-objective minimization of the squared error from a target torque of 0.5 Nm.  
The animation below shows the best shape at each iteration over 200 iterations. The flux-barrier boundaries deform freely, and the second, larger layer expands markedly.  
A slight indentation also develops on the rotor outer edge.  
![Dmodel gradient optimization history](/img/Dmodel_SynRM_gradient_best_individuals.gif)

The GUI after 200 iterations is shown below.  

![Dmodel gradient optimization history](/img/Dmodel_SynRM_gradient_check.png)

---
sidebar_position: 2
---

# IPM8P48S multiphysics optimization
This page introduces the `IPM8P48S_pto_multiphysics` project.  
Based on `IPM8P48S_pto` with an assumed input current of 120 Arms, it performs structural optimization of the IPM8P48S model while accounting for heating and demagnetization.
:::info
Running this project requires the eMotorSolution API.
:::

## Optimization overview
Integration with the auxiliary analysis tool eMachineSim became available in v0.7.0.  
The `IPM8P48S_pto_multiphysics` project adds these constraints to `IPM8P48S_pto`:
- Maximum von Mises stress of 250 MPa at 15,000 rpm.  
- Virtual demagnetized volume fraction of permanent magnets no greater than 5% (non-demagnetized fraction at least 95%).  
A virtual knee point proportional to permanent-magnet temperature is introduced to assess demagnetization.

### Project structure
`IPM8P48S_pto_multiphysics` has the following structure.  
As with pyemsol electromagnetic field analysis, eMachineSim input files go in analysis-case folders of the same name under the project. Analysis conditions are defined in the input files. See the eMachineSim documentation for details.  
```txt
IPM8P48S_pto_structural/
├── transient/
│    └── transient.json  # 磁界解析用pyemsol入力ファイル
├── transient_post/
│    └── transient_post.json  # 鉄損ポスト処理用pyemsol入力ファイル
├── thermal/
│    └── thermal.json  # 熱解析用eMachineSim入力ファイル
├── transient_demag/
│    └── transient_demag.json  # 減磁判定用pyemsol入力ファイル
├── structural/
│    └── structural.json  # 応力解析用eMachineSim入力ファイル
├── IPM8P48S.json  # eMotorSolutionプロジェクトファイル
├── machine.yaml
├── optimization_problem.yaml
└── optimization.yaml
```


### optimization_problem.yaml
The analysis flow for this project is shown below.  
![IPM8P48S PTO multiphysics analysis flow](/img/IPM8P48S_multiphysics_flow.png)

The main parts of `optimization_problem.yaml` are as follows.  
- Analyses run in the top-to-bottom order specified by `case_names`.  
- First, `transient` analyzes one electrical cycle and calculates average torque and torque ripple.  
- `case_dependencies` passes the results of `transient` to `transient_post`. Because the latter reuses the `transient` mesh, `mesh_input` is configured.  
- `transient_post` uses pyemsol post-processing to calculate iron loss from one electrical cycle of analysis results. It is configured to output BDF mesh data containing iron-loss heat generation as `post_geom`, which is passed to `thermal`.  
  - For simplicity, permanent-magnet eddy currents are not analyzed. A full-model equivalent of 5 W of heat is distributed uniformly over the permanent magnets.
- The `thermal` case runs thermal analysis with `post_geom` as input. The `analysis_conditioner` described below outputs the maximum permanent-magnet temperature as `magnet_max_temperature.json`.  
- Finally, `transient_demag` analyzes one electrical cycle under the worst demagnetization condition (maximum negative d-axis current). The `analysis_conditioner` described below sets a virtual knee point proportional to permanent-magnet temperature in the pyemsol input, allowing the demagnetization fraction to be calculated.  
- `structural` runs structural analysis independently of the four cases above and reuses the `transient` mesh.  
```yaml
case_names:
  - transient
  - transient_post
  - thermal
  - transient_demag
  - structural

case_dependencies:
  transient_post:
    source_case: transient
    mesh_input:
      artifact: rotor_mesh2D.msh  # transient時に生成された寸法・トポロジーを使用
      format: gmsh
  thermal:
    source_case: transient_post
    include:
      - rotor_mesh2D.msh
      - pre_geom2D.msh
      - post_geom  # 発熱量を含むメッシュデータ
    mesh_input:
      artifact: post_geom
      format: nastran_bdf
  transient_demag:
    source_case: thermal
    include:
      - rotor_mesh2D.msh
      - pre_geom2D.msh
      - magnet_max_temperature.json  # 永久磁石の最大温度
    mesh_input:
      artifact: rotor_mesh2D.msh
      format: gmsh
  structural:
    source_case: transient
    include:
      - rotor_mesh2D.msh
    mesh_input:
      artifact: rotor_mesh2D.msh  # transient時に生成された寸法・トポロジーを使用
      format: gmsh

objectives:
  - function_name: torque_ripple_percentage
    case_name: transient
    kwargs:
      torque_scale: 8.0

ineq_constraints:
  - function_name: average_torque
    case_name: transient
    kwargs:
      torque_scale: 8.0
    coefficient: -1
    baseline: 160  # 入力電流が120Armsのため、それに見合った最低トルク値を設定
  - function_name: von_mises_stress
    case_name: structural
    kwargs:
      prohibit_seperated: True
    normalization_const: 250e6
    baseline: 250e6
  - function_name: minimum_non_demagnetized_volume_ratio
    case_name: transient_demag
    coefficient: -1
    baseline: 0.95

eq_constraints:
  - function_name: num_connected_components
    case_name: transient
    kwargs:
      physical_tag: 20
    baseline: 1
```


### optimization.yaml
The main parts of `optimization.yaml` are shown below.  
The principal change is the [thermal_permeance_conditioner](../../docs/guides/AnalysisConditioner/thermal_permeance_conditioner.md) for `analysis_conditioner`. See the linked documentation for details.  
Here, the maximum temperature is assumed to be `200.0`\[°C\]. A virtual temperature dependence makes the knee-point-equivalent permeability coefficient rise linearly from room temperature to 200.0 °C.  
```yaml
# optimization dependencies
evaluator:
  name: pyemsol_shape_evaluator
optimizer:
  name: cmaes
  kwargs:
    seed: 42
    bounds: [[40, 45], [1.5, 2.5], [1.0, 2.0], [11, 13], [20, 22],
             [16, 20], [1.0, 2.0], [0.5, 1.5], [4.0, 6.0], [0.0, 1.0]]
level_set_function:
  name: ngnet_mixture
  kwargs:
    sigma: 0.001
    design_region: [[0.0782, 0.0802], [0, 22.5]]
    coordinate: Polar
    boundary_r: 0.0782
    inversed: True
ems_shape_builder:
  name: HoleMagnet55
analysis_conditioner:
  name: thermal_permeance_conditioner
  kwargs:
    full_scale_temperature: 200.0
```


## Optimization example
The GUI after 100 iterations is shown below. The optimization has converged to some extent, with the main objective, torque ripple, decreasing gradually.  
The constraints are satisfied within the first few generations.  
![IPM8P48S PTO multiphysics results](/img/IPM8P48S_multiphysics_check.png)

The figures show rotor temperature distributions for the optimized shape and, for reference, the original IPM8P48S shape under the same conditions (°C).  
The optimized shape has a lower temperature across the rotor. Iron-loss values from post-processing were also lower:
- Optimized shape: 28.7 W.  
- Original shape: 36.3 W.  

The results appear to be affected by several factors, including reduced flux harmonics and changes in heat transfer caused by the geometry itself.  
For the demagnetization constraint, the permanent magnets became thicker, which appears to have produced a shape that is inherently less prone to demagnetization.  
![IPM8P48S PTO multiphysics temperature distribution](/img/IPM8P48S_multiphysics_thermal.png)
![IPM8P48S PTO multiphysics reference temperature distribution](/img/IPM8P48S_multiphysics_thermal_ref.png)

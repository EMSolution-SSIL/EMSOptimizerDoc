---
sidebar_position: 3
---

# thermal_permeance_conditioner
Configures a virtual knee point for [multiphysics optimization](../../../showcase/IPM8P48S/pto_multiphysics.md).

## Overview
Sets a virtual permeability coefficient corresponding to the knee point using the following expression:  
`maximum_check_permeance` * (maximum_temperature - reference_temperature) / (full_scale_temperature - reference_temperature)  
:::info
To enable this feature, configure the EMSolution (pyemsol) input JSON file as follows:  
- Set "11_Print_Output" > "CHECK_PERMEANCE" to `1`.
- Set "17_Field_Source" > the target "MAGNET" > "data" > "CHECK_PERMEANCE" to any value for each target permanent-magnet property.  
See the EMSolution documentation for configuration details.  
For demagnetization analysis using this feature, see the [multiphysics optimization](../../../showcase/IPM8P48S/pto_multiphysics.md) example.
:::

## Configurable keyword arguments
`full_scale_temperature`: Reference temperature representing the maximum temperature.  
`source_case`: Name of the thermal analysis case. Defaults to `thermal`.  
`target_case`: Name of the target case whose knee point is configured. Defaults to `transient_demag`.  
`magnet_property_ids`: Target permanent-magnet property IDs. Defaults to `[50000, 50001]`.  
`reference_temperature`: Reference temperature representing room temperature. Defaults to `25.0`.  
`maximum_check_permeance`: Permeability coefficient corresponding to the knee point at `full_scale_temperature`. `2.0`.  

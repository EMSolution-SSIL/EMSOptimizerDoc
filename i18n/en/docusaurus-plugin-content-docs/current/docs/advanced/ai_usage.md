---
sidebar_position: 6
---

# AI-Assisted Configuration
To perform structural optimization with EMSOptimizer, it is important to configure the configuration files according to the mesh information, analysis conditions, evaluation budget, and other requirements.  
Although configuration can be performed manually, the dedicated EMSOptimizer skill enables you to **use generative AI to draft configurations and consider optimization methods suited to the objective**.  
This page presents examples of using AI to assist with EMSOptimizer configuration.  
:::info
AI may produce incorrect answers or answers that do not match the user's intent.  
Users must verify the content of AI responses and generated configurations themselves.
:::

## Configuring the Skill
EMSOptimizer uses skill-based instructions to provide product-specific knowledge to AI agents.  
Download the skill from the "releases" section of the [GitHub page](https://github.com/EMSolution-SSIL/EMSOptFree) and register it with each AI service. See the documentation for the service you use for specific registration instructions.  

## Case 1: Questions and advice on using the software
A typical use is to ask AI questions or seek advice about using the software. For example, AI can assist with the following tasks.
- Organizing the objective functions, constraints, and analysis case names in `optimization_problem.yaml`
- Identifying configuration options for parallel processing, distributed processing, output settings, and so on
- Drafting configuration adjustments for similar projects based on existing showcases and the User Guide
- Checking for missing options and inconsistent values in configuration files

![Example of an AI explanation of an EMSOptimizer project](/img/ai_usage_qa.png)

## Case 2: Automatically generating optimization configurations
You can also **describe the desired optimization in natural language and have AI generate a draft configuration file**.  
For example, by entering requirements such as “perform multi-objective structural optimization to maximize average torque and reduce torque ripple,” “use CMA-ES for single-objective optimization,” or “run the analysis in parallel,” you can obtain candidate configuration options and a YAML draft.

The following image shows an example in which the mesh and analysis input files for an 8-pole, 12-slot permanent magnet synchronous motor were provided to an AI agent, which generated the corresponding configuration file. The AI agent configures the settings to the extent that they can be inferred from the input. In the image, the skill is registered and referenced as a resource on an MCP server.  

![Example of EMSOptimizer configuration generation by AI](/img/ai_usage_config_generation.png)

After reviewing the configuration, you can also proceed directly to submitting the optimization job.

![Example of EMSOptimizer job submission by AI](/img/ai_usage_job_running.png)

## Case 3: Automating motor modeling and optimization
With eMotorSolution integration, **you can also have an AI agent perform the entire process from motor modeling to running optimization**.  
In the following example, drawings, dimensions, analysis conditions, and other information are provided to an AI agent in PDF format. The agent handles modeling through the eMotorSolution API and configures optimization in EMSOptimizer. The AI agent searches for the closest matching eMotorSolution shape template and performs modeling autonomously. The resulting model is automatically linked to the EMSOptimizer optimization configuration.  

![Example of AI-assisted modeling and optimization configuration](/img/ai_usage_model_generation.png)

The generated model is shown below (based on reference \[16\]).

![AI-generated model](/img/ai_usage_8P12S_model.png)

:::tip
When asking AI to generate a configuration, provide as much detail as possible about the purpose of the target project, whether it is single-objective or multi-objective, the Evaluator to use, analysis case names, the number and ranges of design variables, and required constraints. This makes it more likely that the generated configuration matches the user's intent.
:::

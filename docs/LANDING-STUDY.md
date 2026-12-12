# Educational motor-starter landing study

The landing stays inside the viewport with the company header and contact footer visible. Its central panel handles longer content. Native Studio layout, document state, simulation models, accounts and routing retain their existing implementation.

The new lesson is an ideal Boolean seal-in control study. Press Start to latch KM1 and the motor indication. Press Stop, open the normally-closed Stop contact or remove control supply to release the latch. Restoring Stop or power does not automatically restart the indication; a new Start command is required. Reset clears only this lesson's state. The conceptual three-node signal path is not a wiring drawing or a physical motor model.

The lesson does not calculate voltage, current, mechanical acceleration or protection-device behaviour. It has no hardware output and no connection to the Studio document or account backend. Its state is local to the mounted introductory view. Four existing interface languages are supported; switching language preserves the lesson state.

`motorStarterLogic.test.ts` covers valid start conditions, momentary stop, interlock loss/restoration, power loss/restoration, reset, immutable inputs and invalid energised input states. The focused browser acceptance also checks keyboard controls, responsive company chrome, explanatory disclosure and language retention. Full native Studio regression and production identity checks stay in the existing repository workflows.

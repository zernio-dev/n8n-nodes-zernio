import type { INodeType, INodeTypeDescription } from "n8n-workflow";
import { NodeConnectionTypes } from "n8n-workflow";
import {
  buildZernioLoadOptions,
  ZERNIO_NODE_DESCRIPTION,
  zernioProperties,
  zernioRequestDefaults,
} from "../Zernio/ZernioDescription";

/**
 * Legacy node type kept for backward compatibility.
 *
 * Zernio was formerly called Late, and versions <= 0.9.x shipped this node with
 * the internal type name "late" (n8n-nodes-zernio.late) and the "lateApi"
 * credential. n8n stores that type name in every saved workflow, so it stays
 * registered here. It is hidden from the nodes panel: new workflows use the
 * "Zernio" node (n8n-nodes-zernio.zernio) with the "zernioApi" credential.
 */
export class Late implements INodeType {
  methods = buildZernioLoadOptions("lateApi");

  description: INodeTypeDescription = {
    displayName: "Zernio (Legacy)",
    name: "late",
    icon: { light: "file:../../icons/zernio.svg", dark: "file:../../icons/zernio.svg" },
    hidden: true,
    group: ["transform"],
    version: 1,
    description: ZERNIO_NODE_DESCRIPTION,
    subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
    defaults: {
      name: "Zernio",
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: "lateApi",
        required: true,
      },
    ],
    requestDefaults: zernioRequestDefaults,
    properties: zernioProperties,
  };
}

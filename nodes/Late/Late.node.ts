import type { INodeTypeBaseDescription, IVersionedNodeType } from "n8n-workflow";
import { VersionedNodeType } from "n8n-workflow";
import { ZERNIO_NODE_DESCRIPTION } from "../Zernio/ZernioDescription";
import { ZernioV1 } from "../Zernio/v1/ZernioV1";
import { ZernioV2 } from "../Zernio/v2/ZernioV2";
import { ZernioV3 } from "../Zernio/v3/ZernioV3";

// The verified 0.7.1 package saved "late" in workflows, even with the Zernio
// display name. n8n looks up this name before it selects a node version.
export class Late extends VersionedNodeType {
  constructor() {
    const baseDescription: INodeTypeBaseDescription = {
      displayName: "Zernio",
      name: "late",
      icon: { light: "file:../../icons/zernio.svg", dark: "file:../../icons/zernio.svg" },
      group: ["transform"],
      description: ZERNIO_NODE_DESCRIPTION,
      defaultVersion: 3,
    };
    const nodeVersions: IVersionedNodeType["nodeVersions"] = {
      1: new ZernioV1(baseDescription, 1),
      // Converted .zernio v1 actions use the same API with a different credential.
      1.1: new ZernioV1(baseDescription, 1.1),
      2: new ZernioV2(baseDescription),
      3: new ZernioV3(baseDescription),
    };
    super(nodeVersions, baseDescription);
  }
}

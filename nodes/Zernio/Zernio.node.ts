import type { INodeTypeBaseDescription, IVersionedNodeType } from "n8n-workflow";
import { VersionedNodeType } from "n8n-workflow";
import { ZERNIO_NODE_DESCRIPTION } from "./ZernioDescription";
import { ZernioV1 } from "./v1/ZernioV1";
import { ZernioV2 } from "./v2/ZernioV2";
import { ZernioV3 } from "./v3/ZernioV3";

export class Zernio extends VersionedNodeType {
  constructor() {
    const baseDescription: INodeTypeBaseDescription = {
      displayName: "Zernio",
      name: "zernio",
      icon: { light: "file:../../icons/zernio.svg", dark: "file:../../icons/zernio.svg" },
      group: ["transform"],
      description: ZERNIO_NODE_DESCRIPTION,
      defaultVersion: 3,
    };
    const nodeVersions: IVersionedNodeType["nodeVersions"] = {
      1: new ZernioV1(baseDescription),
      2: new ZernioV2(baseDescription),
      3: new ZernioV3(baseDescription),
    };
    super(nodeVersions, baseDescription);
  }
}

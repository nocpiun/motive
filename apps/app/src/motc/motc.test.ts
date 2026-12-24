import { describe, expect, it } from "vitest";

import { MOTC } from ".";
import sampleFile from "./sample.mot?raw";

describe("motc-tests", () => {
  it("parses the example with tabs, spaces and Windows line endings", () => {
    const source = sampleFile.replace(/\r\n/g, "\n");
    const expected = MOTC.parse(source);
    const tabbed = source.replace(/^ +/gm, (indent) => indent.replaceAll("  ", "\t"));
    expect(expected.chunks[0].members.map((item) => item.name)).toEqual(["ball", "block"]);
    expect(MOTC.parse(tabbed)).toEqual(expected);
    expect(MOTC.parse(source.replace(/\n/g, "\r\n"))).toEqual(expected);
  });

  it("parse", () => {
    const sample = `#name Sample Map
#description This is a sample description!
#author NriotHrreion

@objects {
  ball {
    id: ball1
    name: m
    mass: 5
  }

  block {
    id: block1
    name: M
    mass: 10
  }
}

@when {
  3s {
    delete ball1
    delete block1
  }
}`;
    const expectedResult = {
      metadata: {
        name: "Sample Map",
        description: "This is a sample description!",
        author: "NriotHrreion"
      },
      chunks: [
        {
          name: "objects",
          members: [
            {
              name: "ball",
              properties: {
                "id": "ball1",
                "name": "m",
                "mass": "5"
              }
            },
            {
              name: "block",
              properties: {
                "id": "block1",
                "name": "M",
                "mass": "10"
              }
            }
          ]
        },
        {
          name: "when",
          members: [
            {
              name: "3s",
              statements: [
                { verb: "delete", args: ["ball1"] },
                { verb: "delete", args: ["block1"] }
              ]
            }
          ]
        }
      ]
    };
    expect(MOTC.parse(sample)).toEqual(expectedResult);
  });
});

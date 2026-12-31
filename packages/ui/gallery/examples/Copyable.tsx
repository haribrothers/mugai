import { Copyable } from "../../src";

export const about = { group: "Content", order: 9, height: 280, width: 640 } as const;

const file = `services:
  mugai:
    image: ghcr.io/mugai/server:1.1
    ports: ["8080:8080"]
    volumes: ["./data:/data"]`;
const Example = () => (
  <div className="col" style={{ width: 560 }}>
    <div>
      <p className="cap">One line: an address or a command</p>
      <Copyable label="Invitation link" text="https://notes.tiffin.example/join/k3v8-qp2m" />
    </div>
    <div>
      <p className="cap">A whole file</p>
      <Copyable label="Compose file" text={file} />
    </div>
  </div>
);
export default Example;

import { QrCode } from "../../src";

export const about = { group: "Content", order: 10, height: 330, width: 640 } as const;

/** Two finished codes, each row as a number whose bits are the squares. */
const join =
  "1fcb06a7f 104d35841 175c61e5d 175924b5d 175071c5d 105dcab41 1fd55557f 1017e00 17caca67c 9029b76d 105be855e 1d07af21f 26a51f90 298249ef 117fb9cfe 1fa6208c6 16c8693bb 8b813e6d 2d6b583a 21ec0dbd 1acc26b93 1a15f16c9 11598ed5e 148cd3f6f 134c5e5f1 1cdb115 1fc6b875e 1059ee31f 175031df3 175caca91 175671e68 104120a04 1fd2e953a";
const signIn =
  "1fd3b4e7f 1041df941 17485eb5d 1756f765d 1750f045d 105456141 1fd55557f 1d0ee00 117f0a8f9 1d8a7120f 16c32d73a 1c0a6c9e2 cd3c8678 a3d74cc0 a472125e 701aca63 ee0097d4 1baf42a4 550adeb8 49fdcf10 19665b561 10b738c66 6ce28bce 2b96bbd1 1a45fbdfc 1534f14 1fd4e1d52 104d8bd12 175daf5f9 1745516f4 174328954 10436ca10 1fd27ffed";
const squares = (code: string) => {
  const rows = code.split(" ");
  return rows.map((row) =>
    [...BigInt(`0x${row}`).toString(2).padStart(rows.length, "0")].map((bit) => bit === "1"),
  );
};
const joinSquares = squares(join);
const signInSquares = squares(signIn);

export default () => (
  <div className="row" style={{ alignItems: "flex-start", gap: 40 }}>
    <div>
      <p className="cap">208, to be read from another device</p>
      <QrCode squares={joinSquares} />
    </div>
    <div>
      <p className="cap">144, for a sign-in app</p>
      <QrCode size={144} squares={signInSquares} label="A square code for a sign-in app" />
    </div>
  </div>
);

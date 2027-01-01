# Contributing

Thank you for wanting to help. Mugai is at its beginning: there is no release yet, and a lot of it is still moving. Reports and questions are welcome from now on. Before you write code for more than a small fix, open an issue first, so that we can say whether it fits and nobody works in vain.

## Set up a computer
You need [Rust](https://rustup.rs), [Node.js](https://nodejs.org) 24 or later, [pnpm](https://pnpm.io) and what [Tauri asks for](https://tauri.app/start/prerequisites/) on your system. The right version of Rust installs itself.

```sh
pnpm install
pnpm wasm       # makes the rules for the screens; the first time takes a few minutes
pnpm dev        # the app on this computer
pnpm dev:web    # the same screens in a browser, at http://127.0.0.1:5180
pnpm dev:parts  # the page that shows every part of the design
```

## Before you open a pull request
```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm check:a11y
```
CI runs the same, on macOS, Windows and Ubuntu.

- One pull request changes one thing. Say what changes for the people who use Mugai and how you checked it. Add pictures for anything that can be seen.
- New behaviour comes with a test.
- A commit reads like `feat(pages): slash menu` or `fix(rules): round a half to even`.
- Every word that a person reads is in `packages/copy`.
- If you change a type in `crates/contract`, run `pnpm contract` and commit what it makes.
- If you change something in `crates/rules`, run `pnpm wasm` before the tests.

## Where things are
| Folder | Holds |
| --- | --- |
| `apps/app` | The app for six platforms: the start of the screens, and the shell in Rust |
| `apps/web` | The start of the screens in a browser |
| `crates/contract` | Every type that the core and the screens share |
| `crates/core` | Every command. Nothing else decides who may do what |
| `crates/store` | The database, and nothing else uses it |
| `crates/rules` | Calculations. It touches no file, no clock and no network |
| `crates/testkit` | What tests need, such as a very large workspace |
| `packages/ui` | The parts of the design. They know nothing about the app |
| `packages/screens` | The screens |
| `packages/copy` | Every text |

Which of them may use which is checked by `pnpm lint` and `pnpm test`.

## The agreement
Mugai is published under the [AGPL-3.0](LICENSE). App stores ask for terms that this licence alone doesn't allow, so the owner of the code gives them an added permission. That is only possible for code whose authors agree. So we ask you to agree to this when you contribute for the first time.

> **Contributor agreement, version 1**
>
> 1. "Contribution" is anything I send to this project to become part of it: code, texts, pictures or tests.
> 2. I keep the copyright in my contributions.
> 3. I give Hari Prasad, the owner of this project, a lasting, worldwide, free and irrevocable licence to use, change and pass on my contributions, to let others do so, and to publish them as part of Mugai under the AGPL-3.0 and also under other terms, such as those of app stores.
> 4. Whatever other terms are used, my contributions also stay available to everyone under the AGPL-3.0.
> 5. For patents of mine that my contributions would infringe, I give the same permission to everyone who uses Mugai.
> 6. The contributions are my own work, or I have the right to pass them on like this. If my employer has rights in them, they have agreed. Where a part comes from somebody else, I say so and name its licence.
> 7. I give contributions as they are, without any warranty.

To agree, write this in your first pull request:

> I have read the contributor agreement, version 1, in CONTRIBUTING.md and I agree to it.

## Security
Please don't report a security problem in an issue. [SECURITY.md](SECURITY.md) says how.

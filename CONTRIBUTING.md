# Contributing to TinyDictate

Contributions are welcome.

1. Fork the repository and clone your fork.
2. Create a descriptive feature or fix branch from the default `develop` branch.
3. Keep the change focused, follow `AGENTS.md`, and run `npm test`, `npm run lint`, and `npm run build`.
4. Test user-facing changes with non-sensitive sample data, including the Chrome permission and field-selection flow when relevant.
5. Open a pull request targeting `develop`. Describe the change, how it was tested, and any known limitations.

The maintainer reviews and decides whether to merge contributions. The `main`
branch is reserved for stable releases; external contributors should not target
it directly. Opening a pull request never grants write access to the repository.

Keep microphone audio on-device, keep the extension permissions minimal, and never
enable automated form submission or bypass Chrome security restrictions.
Report vulnerabilities privately to the maintainer via the public profile link
before disclosing sensitive details in an issue.

By submitting contributions, you agree to license your contributions under
Apache-2.0, consistent with the project license and third-party notices.

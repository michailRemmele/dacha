const JSDOMEnvironment = require('jest-environment-jsdom').default;

// https://github.com/facebook/jest/blob/v29.4.3/website/versioned_docs/version-29.4/Configuration.md#testenvironment-string
class FixJSDOMEnvironment extends JSDOMEnvironment {
  constructor(...args) {
    super(...args);

    // FIXME https://github.com/jsdom/jsdom/issues/3363
    this.global.structuredClone = structuredClone;

    // FIXME https://github.com/jsdom/jsdom/issues/1612
    this.global.crypto.randomUUID = crypto.randomUUID.bind(crypto);

    // jsdom has no layout engine to report size changes.
    this.global.ResizeObserver = class {
      observe() {}

      unobserve() {}

      disconnect() {}
    };
  }
}

module.exports = FixJSDOMEnvironment;

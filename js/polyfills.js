// Ergänzungen für Safari (iPad): PDF.js liest Datenströme mit „for await … of“,
// Safari kann ReadableStream aber (noch) nicht so durchlaufen.
// Läuft im Hauptfenster und im PDF-Worker.
if (typeof ReadableStream !== 'undefined' && !ReadableStream.prototype[Symbol.asyncIterator]) {
  const values = function ({ preventCancel = false } = {}) {
    const reader = this.getReader();
    return {
      async next() {
        try {
          const result = await reader.read();
          if (result.done) reader.releaseLock();
          return result;
        } catch (e) {
          reader.releaseLock();
          throw e;
        }
      },
      async return(value) {
        if (!preventCancel) {
          const cancelled = reader.cancel(value);
          reader.releaseLock();
          await cancelled;
        } else {
          reader.releaseLock();
        }
        return { done: true, value };
      },
      [Symbol.asyncIterator]() { return this; }
    };
  };
  Object.defineProperty(ReadableStream.prototype, 'values', { value: values, configurable: true, writable: true });
  Object.defineProperty(ReadableStream.prototype, Symbol.asyncIterator, { value: values, configurable: true, writable: true });
}

const VALID_POLICIES = new Set(["parallel", "replace", "singleton", "drop"]);

function milliseconds(duration) {
  if (typeof duration === "number" && Number.isFinite(duration)) return Math.max(0, duration);
  if (!duration || typeof duration !== "object" || !Number.isFinite(duration.value)) {
    throw new TypeError("Expected a finite duration or time-unit value");
  }
  const scale = { ns: 0.000001, us: 0.001, ms: 1, s: 1000, min: 60000, h: 3600000 };
  if (!Object.hasOwn(scale, duration.unit)) throw new TypeError("Unsupported time unit: " + duration.unit);
  return Math.max(0, duration.value * scale[duration.unit]);
}

function abortError(signal) {
  if (signal?.reason instanceof Error) return signal.reason;
  if (typeof DOMException === "function") return new DOMException("Task aborted", "AbortError");
  const error = new Error("Task aborted");
  error.name = "AbortError";
  return error;
}

function throwIfAborted(signal) {
  if (signal?.aborted) throw abortError(signal);
}

function defaultSleep(duration, signal) {
  const wait = milliseconds(duration);
  return new Promise((resolve, reject) => {
    throwIfAborted(signal);
    const timer = setTimeout(finish, wait);
    function finish() {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }
    function cancel() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      reject(abortError(signal));
    }
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

function defaultYield(signal) {
  throwIfAborted(signal);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, 0);
    function cancel() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      reject(abortError(signal));
    }
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

function schedulerFrom(candidate, fallback) {
  if (candidate == null) return fallback;
  if (typeof candidate !== "object") throw new TypeError("Scheduler must be an object");
  return {
    yield: typeof candidate.yield === "function" ? candidate.yield.bind(candidate) : fallback.yield,
    sleep: typeof candidate.sleep === "function" ? candidate.sleep.bind(candidate) : fallback.sleep
  };
}

export function createTaskRuntime(actionModule, taskNames = [], functionNames = [], options = {}) {
  const knownTasks = new Set(taskNames);
  const knownFunctions = new Set(functionNames);
  const active = new Map();
  const byName = new Map();
  let nextId = 1;
  let destroyed = false;
  let defaultPolicy = options.policy || "parallel";
  if (!VALID_POLICIES.has(defaultPolicy)) throw new TypeError("Unknown task concurrency policy: " + defaultPolicy);

  let defaultScheduler = schedulerFrom(options.scheduler, {
    yield: defaultYield,
    sleep: defaultSleep
  });

  const schedulerView = Object.freeze({
    yield(signal) { return defaultScheduler.yield(signal); },
    sleep(duration, signal) { return defaultScheduler.sleep(duration, signal); }
  });

  function configureScheduler(nextScheduler) {
    if (destroyed) throw new Error("Task runtime has been destroyed");
    if (nextScheduler == null || typeof nextScheduler !== "object") throw new TypeError("Scheduler must be an object");
    defaultScheduler = schedulerFrom({ ...defaultScheduler, ...nextScheduler }, {
      yield: defaultYield,
      sleep: defaultSleep
    });
    return schedulerView;
  }

  function invoke(name, ...args) {
    if (!knownFunctions.has(name) || typeof actionModule[name] !== "function") {
      throw new Error("Unknown ZTMF runtime function: " + name);
    }
    return actionModule[name](...args);
  }

  function startTask(name, args = [], taskOptions = {}) {
    if (destroyed) throw new Error("Task runtime has been destroyed");
    if (!knownTasks.has(name) || typeof actionModule[name] !== "function") {
      throw new Error("Unknown ZTMF task: " + name);
    }
    if (!Array.isArray(args)) throw new TypeError("Task arguments must be an array");

    const policy = taskOptions.policy || defaultPolicy;
    if (!VALID_POLICIES.has(policy)) throw new TypeError("Unknown task concurrency policy: " + policy);
    const existing = [...(byName.get(name) || [])]
      .filter((handle) => handle.status === "running" || handle.status === "paused");

    if (policy === "singleton" && existing.length) return existing[0];
    if (policy === "drop" && existing.length) return null;
    if (policy === "replace") {
      for (const handle of existing) handle.stop("Replaced by a newer task run");
    }

    const id = nextId++;
    const controller = new AbortController();
    const externalSignal = taskOptions.signal;
    let removeExternalAbort = null;
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort(externalSignal.reason);
      else {
        const forwardAbort = () => {
          controller.abort(externalSignal.reason);
          resolveResume?.();
        };
        externalSignal.addEventListener("abort", forwardAbort, { once: true });
        removeExternalAbort = () => externalSignal.removeEventListener("abort", forwardAbort);
      }
    }

    let status = "running";
    let paused = false;
    let resumeGate = null;
    let resolveResume = null;
    const taskScheduler = schedulerFrom(taskOptions.scheduler, defaultScheduler);

    async function checkpoint() {
      if (paused) await resumeGate;
      throwIfAborted(controller.signal);
    }

    const taskContext = Object.freeze({
      signal: controller.signal,
      runtime,
      checkpoint,
      async yield() {
        await checkpoint();
        await taskScheduler.yield(controller.signal);
        await checkpoint();
      },
      async sleep(duration) {
        await checkpoint();
        await taskScheduler.sleep(duration, controller.signal);
        await checkpoint();
      }
    });

    const handle = {
      id,
      name,
      signal: controller.signal,
      get status() { return status; },
      promise: null,
      stop(reason = "Task stopped") {
        if (status !== "running" && status !== "paused") return false;
        status = "stopping";
        controller.abort(new Error(String(reason)));
        if (resolveResume) resolveResume();
        return true;
      },
      pause() {
        if (status !== "running") return false;
        status = "paused";
        paused = true;
        resumeGate = new Promise((resolve) => { resolveResume = resolve; });
        return true;
      },
      resume() {
        if (status !== "paused") return false;
        status = "running";
        paused = false;
        const resolve = resolveResume;
        resolveResume = null;
        resumeGate = null;
        resolve?.();
        return true;
      }
    };

    active.set(id, handle);
    if (!byName.has(name)) byName.set(name, new Set());
    byName.get(name).add(handle);

    handle.promise = Promise.resolve()
      .then(() => {
        throwIfAborted(controller.signal);
        return actionModule[name](...args, taskContext);
      })
      .then((value) => {
        if (controller.signal.aborted || status === "stopping") {
          status = "cancelled";
          throw abortError(controller.signal);
        }
        status = "completed";
        return value;
      }, (error) => {
        status = controller.signal.aborted ? "cancelled" : "failed";
        throw error;
      })
      .finally(() => {
        removeExternalAbort?.();
        active.delete(id);
        const collection = byName.get(name);
        collection?.delete(handle);
        if (collection?.size === 0) byName.delete(name);
      });

    // Avoid unhandled rejections when a caller uses the handle only for cancellation.
    handle.promise.catch(() => {});
    return Object.freeze(handle);
  }

  function runTask(name, args = [], taskOptions = {}) {
    const handle = startTask(name, args, taskOptions);
    return handle ? handle.promise : Promise.resolve(null);
  }

  function stopTask(id, reason) {
    return active.get(id)?.stop(reason) || false;
  }

  function stopAll(reason = "Application destroyed") {
    for (const handle of active.values()) handle.stop(reason);
  }

  const runtime = Object.freeze({
    invoke,
    startTask,
    runTask,
    stopTask,
    stopAll,
    configureScheduler,
    get activeTasks() {
      return Object.freeze([...active.values()].map((handle) => Object.freeze({
        id: handle.id,
        name: handle.name,
        status: handle.status
      })));
    },
    scheduler: schedulerView
  });

  return Object.freeze({
    invoke: runtime.invoke,
    startTask: runtime.startTask,
    runTask: runtime.runTask,
    stopTask: runtime.stopTask,
    stopAll: runtime.stopAll,
    configureScheduler: runtime.configureScheduler,
    get activeTasks() { return runtime.activeTasks; },
    scheduler: schedulerView,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopAll();
    }
  });
}

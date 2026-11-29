export default {
  apiVersion: 1,
  root: "output",
  props: {
    label: { type: "string", required: false, default: "Badge" }
  },
  events: {
    activate: "string"
  },
  create(context) {
    const root = document.createElement("output");
    root.className = "molt-badge";
    root.textContent = context.props.label;
    return {
      root,
      connected() {
        root.addEventListener(
          "click",
          () => context.emit("activate", context.props.label),
          { signal: context.signal }
        );
      },
      destroy() {}
    };
  }
};

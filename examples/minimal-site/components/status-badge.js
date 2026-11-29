export default {
  apiVersion: 1,
  root: "output",

  props: {
    value: { type: "number", required: true },
    label: { type: "string", required: false, default: "Value" }
  },

  events: {
    activate: "number"
  },

  create(context) {
    const root = document.createElement("output");
    let props = context.props;

    const render = () => {
      root.textContent = `${props.label}: ${props.value}`;
    };

    render();

    return {
      root,

      connected() {
        root.addEventListener(
          "click",
          () => context.emit("activate", props.value),
          { signal: context.signal }
        );

        context.slots.default?.mount(root);
      },

      update({ props: nextProps }) {
        props = nextProps;
        render();
      },

      destroy() {
        // Any non-signal-owned resource is released here.
      }
    };
  }
};

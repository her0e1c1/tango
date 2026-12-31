export function busy(collect: boolean) {
  const hop = (left: number) => {
    if (left === 0) return;
    queueMicrotask(() => {
      if (collect) (Reflect.get(globalThis, "gc") as (options: object) => void)({ type: "minor" });
      hop(left - 1);
    });
  };
  hop(10);
  return "returned";
}
export default () => <p>ready</p>;

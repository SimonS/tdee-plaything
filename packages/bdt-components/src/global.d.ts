declare module "*.module.css";
declare module "*.css?raw" {
  const content: string;
  export default content;
}
declare module "*.scss";

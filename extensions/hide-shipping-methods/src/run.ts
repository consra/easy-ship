import type {
  RunInput,
  FunctionRunResult,
} from "../generated/api";

const NO_CHANGES: FunctionRunResult = {
  operations: [],
};

type Configuration = {
  hideShippingMethods: boolean;
};

export function run(input: RunInput): FunctionRunResult {
  const configuration: Configuration = JSON.parse(
    input?.deliveryCustomization?.metafield?.value ?? "{}"
  );

  // if (!configuration?.hideShippingMethods) {
  //   return NO_CHANGES;
  // }

  let deliveryhandles = [];

  for (const deliveryGroup of input.cart.deliveryGroups) {
    for (const deliveryOption of deliveryGroup.deliveryOptions) {
      deliveryhandles.push({handle: deliveryOption.handle, title: deliveryOption.title});
    }
  }

  if (deliveryhandles.length === 0) {
    return NO_CHANGES;
  }

  const operations = deliveryhandles.map((deliveryHandle, index) => {
    // For the first option, rename it instead of hiding
    if (index === 0) {
      return {
        rename: {
          deliveryOptionHandle: deliveryHandle.handle,
          title: "Metoda de livrare a fost deja selectata"
        }
      };
    }
    
    // Hide all other options
    return {
      hide: {
        deliveryOptionHandle: deliveryHandle.handle
      }
    };
  });

  return {
    operations: operations
  };
};
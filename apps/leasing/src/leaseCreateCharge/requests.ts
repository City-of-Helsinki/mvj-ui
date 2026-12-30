import callApi from "@/api/callApi";
import callApiPaginated from "@/api/callApiPaginated";
import createUrl from "@/api/createUrl";
export const fetchAttributes = (): Generator<any, any, any> => {
  return callApi(
    new Request(createUrl(`lease_create_charge/`), {
      method: "OPTIONS",
    }),
  );
};
export const fetchReceivableTypes = (
  serviceUnitId: number,
): Generator<any, any, any> => {
  return callApiPaginated(
    new Request(
      createUrl(`receivable_type/`, {
        service_unit: serviceUnitId,
      }),
      {
        method: "GET",
      },
    ),
  );
};

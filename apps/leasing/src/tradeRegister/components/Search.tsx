import React, { memo } from "react";
import { Row, Column } from "@/components/grid/Grid";
import { Form, Field } from "react-final-form";
import { Button, ButtonVariant, TextInput } from "hds-react";
import SearchRow from "@/components/search/SearchRow";

type Props = {
  onSearch: (values: Record<string, any>) => void;
  initialValues?: Record<string, any>;
};

const Search: React.FC<Props> = ({ onSearch, initialValues }) => {
  const handleSearch = (values: Record<string, any>) => {
    onSearch({ ...values });
  };

  return (
    <Form
      onSubmit={handleSearch}
      initialValues={initialValues}
      render={({ handleSubmit }) => (
        <form onSubmit={handleSubmit}>
          <SearchRow style={{ marginBottom: 15 }}>
            <Row>
              <Column small={9}>
                <Field name="business_id">
                  {({
                    input: { value, onBlur, onChange, onFocus },
                    meta: { invalid },
                  }) => (
                    <TextInput
                      id="business_id"
                      label="Y-tunnus"
                      value={value || ""}
                      onBlur={onBlur}
                      onChange={onChange}
                      onFocus={onFocus}
                      invalid={invalid}
                      style={{ width: "100%" }}
                    />
                  )}
                </Field>
              </Column>
              <Column
                small={3}
                style={{ display: "flex", alignItems: "flex-end" }}
              >
                <Button variant={ButtonVariant.Primary} type="submit">
                  Hae
                </Button>
              </Column>
            </Row>
          </SearchRow>
        </form>
      )}
    />
  );
};

export default memo(Search);

import React from "react";

import FinanceWizardModal, {
  type FinanceWizardConfig,
  type FinanceWizardModalProps,
} from "./FinanceWizardModal";
import type { PersonalExpense } from "../types";

interface PersonalFinanceWizardModalProps {
  visible: boolean;
  onClose: () => void;
  selectedMode?: "local" | "home";
  initialType?: "income" | "expense";
  editExpense?: PersonalExpense;
  onCompleted?: FinanceWizardModalProps["onCompleted"];
}

export default function PersonalFinanceWizardModal({
  visible,
  onClose,
  selectedMode = "local",
  initialType = "expense",
  editExpense,
  onCompleted,
}: PersonalFinanceWizardModalProps) {
  const config: FinanceWizardConfig = editExpense
    ? { flow: "transaction", mode: "edit", entity: editExpense }
    : {
        flow: "transaction",
        mode: "create",
        initialType,
      };

  return (
    <FinanceWizardModal
      visible={visible}
      onClose={onClose}
      selectedMode={selectedMode}
      config={config}
      onCompleted={onCompleted}
    />
  );
}


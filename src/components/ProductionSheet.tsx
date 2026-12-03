import { useClosingTransition } from "../motion/settings";
import {
  MotionButton as Button,
  MotionIconButton as IconButton,
  AnimatedListItem,
  successHaptic,
} from "../motion/components";
import React, { useRef, useState } from "react";
import { View } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Pencil, Trash2, Plus, Check } from "lucide-react-native";

import { Category } from "../types";
import { CATEGORY } from "../constants/kpi";
import { useKpiStore } from "../stores/kpiStore";
import { useKpi } from "../hooks/useKpi";
import { number } from "../utils/format";
import { parseDecimal } from "../utils/validation";
import { Confirm, Panel, Sheet, styles, useNotify } from "./common";
export function ProductionSheet({
  category,
  onClose: onClosed,
  quick = false,
}: {
  category: Category;
  onClose: () => void;
  quick?: boolean;
}) {
  const { closing, close: onClose } = useClosingTransition(onClosed);
  const store = useKpiStore();
  const result = useKpi();
  const theme = useTheme();
  const notify = useNotify();
  const [editing, setEditing] = useState<string | null | undefined>(
    quick ? null : undefined,
  );
  const [value, setValue] = useState("");
  const [pcb, setPcb] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState("");
  const lock = useRef(false);
  const info = CATEGORY[category];
  const entries = store[category];
  const [seen, setSeen] = useState(() => new Set(entries.map((e) => e.id)));
  const begin = (id: string | null) => {
    setSeen(new Set(entries.map((e) => e.id)));
    const entry = entries.find((e) => e.id === id);
    setEditing(id);
    setError("");
    lock.current = false;
    setValue(entry ? String("units" in entry ? entry.units : entry.boxes) : "");
    setPcb(entry && "pcb" in entry ? String(entry.pcb) : "");
  };
  const save = () => {
    if (lock.current) return;
    lock.current = true;
    try {
      store.save(
        category,
        category === "mixOdd"
          ? { units: parseDecimal(value) }
          : {
              boxes: parseDecimal(value),
              ...(category === "mixEven" ? { pcb: parseDecimal(pcb) } : {}),
            },
        editing ?? undefined,
      );
      successHaptic();
      notify(editing ? "Đã cập nhật sản lượng." : "Đã thêm sản lượng.");
      setEditing(undefined);
      if (quick) onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lưu được.");
      lock.current = false;
    }
  };
  const total =
    category === "even"
      ? result.totalEvenBoxes
      : category === "mixOdd"
        ? result.netMixOddUnits
        : result.totalMixEvenBoxes;
  return (
    <>
      <Sheet
        visible={!closing && editing === undefined}
        title={info.name}
        onClose={onClose}
      >
        <Panel>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>
            TỔNG SẢN LƯỢNG
          </Text>
          <Text
            variant="headlineMedium"
            style={{ color: info.color, fontWeight: "700" }}
          >
            {number(total)} {info.unit}
          </Text>
          {category === "mixOdd" && (
            <Text>
              Tổng nhập {number(result.grossMixOddUnits)} − Khấu trừ{" "}
              {number(result.totalDeductedUnits)} Units
            </Text>
          )}
          {category === "mixEven" && (
            <Text>
              {number(result.totalDeductedUnits)} Units khấu trừ khỏi Mix Lẻ
            </Text>
          )}
        </Panel>
        <Text variant="titleMedium">
          Các lần nhập · {entries.length} bản ghi
        </Text>
        {entries.length === 0 ? (
          <Text style={{ color: theme.colors.onSurfaceVariant }}>
            Chưa có sản lượng. Thêm lần nhập đầu tiên.
          </Text>
        ) : (
          entries.map((entry, index) => (
            <AnimatedListItem
              key={entry.id}
              initial={seen.has(entry.id)}
              changed={JSON.stringify(entry)}
            >
              <Panel style={[styles.row, { backgroundColor: "transparent" }]}>
                <Text style={{ color: theme.colors.onSurfaceVariant }}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700" }}>
                    {number("units" in entry ? entry.units : entry.boxes)}{" "}
                    {info.unit}
                  </Text>
                  {"pcb" in entry && (
                    <Text style={{ fontSize: 12 }}>
                      PCB {number(entry.pcb)} ·{" "}
                      {number(entry.pcb * entry.boxes)} Units
                    </Text>
                  )}
                </View>
                <IconButton
                  accessibilityLabel={`Sửa lần nhập ${index + 1}`}
                  icon={(p) => <Pencil {...p} size={18} />}
                  onPress={() => begin(entry.id)}
                />
                <IconButton
                  accessibilityLabel={`Xóa lần nhập ${index + 1}`}
                  icon={(p) => <Trash2 {...p} size={18} />}
                  iconColor={theme.colors.error}
                  onPress={() => setDeleting(entry.id)}
                />
              </Panel>
            </AnimatedListItem>
          ))
        )}
        <Button
          mode="contained"
          icon={(p) => <Plus {...p} />}
          onPress={() => begin(null)}
        >
          Thêm sản lượng
        </Button>
        <Text style={styles.footer}>
          Sản lượng hôm nay được tự động lưu trên thiết bị.
        </Text>
      </Sheet>
      <Sheet
        visible={!closing && editing !== undefined}
        title={`${editing ? "Sửa" : "Thêm"} ${info.name}`}
        onClose={() => (quick ? onClose() : setEditing(undefined))}
      >
        <View style={[styles.row, { alignItems: "flex-start" }]}>
          {category === "mixEven" && (
            <TextInput
              mode="outlined"
              label="PCB"
              accessibilityLabel="PCB"
              value={pcb}
              onChangeText={setPcb}
              keyboardType="number-pad"
              style={{ flex: 1 }}
              autoFocus
            />
          )}
          <TextInput
            mode="outlined"
            label={category === "mixOdd" ? "Số lượng (Units)" : "Số thùng"}
            accessibilityLabel={
              category === "mixOdd" ? "Số lượng (Units)" : "Số thùng"
            }
            value={value}
            onChangeText={setValue}
            keyboardType="number-pad"
            style={{ flex: 1 }}
            autoFocus={category !== "mixEven"}
            onSubmitEditing={save}
          />
        </View>
        <Panel style={{ backgroundColor: theme.colors.surfaceVariant }}>
          <Text>
            {category === "even"
              ? "Chỉ nhập số thùng. KPI được tính tự động."
              : category === "mixOdd"
                ? "Nhập tổng Units trước khi khấu trừ Mix Chẵn."
                : `Khấu trừ khỏi Mix Lẻ: ${Number.isSafeInteger(parseDecimal(pcb) * parseDecimal(value)) ? number(parseDecimal(pcb) * parseDecimal(value)) : "—"} Units. Nếu là sản lượng mới, hãy cộng Units gốc vào Mix Lẻ trước.`}
          </Text>
        </Panel>
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {error}
          </Text>
        )}
        <Button mode="contained" icon={(p) => <Check {...p} />} onPress={save}>
          Xác nhận
        </Button>
        <Text style={styles.footer}>My KPI · Tự động lưu theo ngày</Text>
      </Sheet>
      <Confirm
        visible={!!deleting}
        title="Xóa lần nhập?"
        message="Tổng sản lượng và KPI sẽ được tính lại."
        onCancel={() => setDeleting("")}
        onConfirm={() => {
          store.remove(category, deleting);
          successHaptic();
          setDeleting("");
          notify("Đã xóa lần nhập.");
        }}
      />
    </>
  );
}

import React, { useMemo, useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';

type Item = { label: string; value: any };

interface Props {
  items: Item[];
  value?: any;
  onValueChange: (v: any) => void;
  inputStyle?: any;
  placeholder?: string;
}

const JSFallbackPicker: React.FC<Props> = ({ items, value, onValueChange, inputStyle, placeholder }) => {
  const [open, setOpen] = useState(false);

  const selectedLabel = useMemo(() => {
    const it = items.find(i => i.value === value);
    if (it) return it.label;
    return placeholder ?? (items[0] && items[0].label) ?? '';
  }, [items, value, placeholder]);

  const textColor = (inputStyle && (inputStyle as any).color) || '#000';
  const inactiveColor = (inputStyle && (inputStyle as any).inactiveColor) || '#666';
  // Determine a theme-aware selected background. If caller provides highlightColor,
  // use it; otherwise infer from text color (white text => dark theme).
  const selectedBgDefault = (inputStyle && (inputStyle as any).highlightColor) || (String(textColor).toLowerCase() === '#fff' || String(textColor).toLowerCase() === 'white' ? '#2a2a2a' : '#f6f6f6');
  return (
    <>
      <TouchableOpacity onPress={() => setOpen(true)} style={[styles.input, inputStyle]}> 
        <Text style={{ color: textColor }}>{selectedLabel}</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={styles.backdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.sheet}>
                <View style={styles.sheetHeader}>
                  <TouchableOpacity onPress={() => setOpen(false)} style={styles.cancelBtn} accessibilityRole="button">
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
                <FlatList
                  data={items}
                  keyExtractor={(item, idx) => String(item.value ?? idx)}
                  renderItem={({ item }) => {
                    const selected = item.value === value;
                    return (
                      <TouchableOpacity
                        style={[styles.item, selected ? { backgroundColor: selectedBgDefault } : undefined]}
                        onPress={() => {
                          onValueChange(item.value);
                          setOpen(false);
                        }}
                        accessibilityRole="button"
                      >
                        <Text style={[styles.itemText, { color: selected ? textColor : inactiveColor, fontWeight: selected ? '600' : '400' }]}>{item.label}</Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  input: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: { backgroundColor: '#fff', maxHeight: '50%', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  sheetHeader: { padding: 8, alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: '#eee' },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  cancelText: { color: '#007AFF', fontWeight: '600' },
  item: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  itemSelected: { backgroundColor: '#f6f6f6' },
  itemText: { fontSize: 16 },
});

export default JSFallbackPicker;

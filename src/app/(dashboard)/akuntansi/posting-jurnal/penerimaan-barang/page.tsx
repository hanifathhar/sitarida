import PostingJurnalView from "@/components/akuntansi/PostingJurnalView";

export default function JurnalPenerimaanBarangPage() {
  return (
    <PostingJurnalView
      jenis="penerimaan-barang"
      title="Jurnal Penerimaan Barang"
      subtitle="Posting jurnal akuntansi atas penerimaan barang persediaan (trhpenerimaan_brg)"
      sourceLabel="trhpenerimaan_brg"
    />
  );
}

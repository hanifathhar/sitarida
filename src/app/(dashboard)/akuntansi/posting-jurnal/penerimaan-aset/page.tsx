import PostingJurnalView from "@/components/akuntansi/PostingJurnalView";

export default function JurnalPenerimaanAsetPage() {
  return (
    <PostingJurnalView
      jenis="penerimaan-aset"
      title="Jurnal Penerimaan Aset"
      subtitle="Posting jurnal akuntansi atas penerimaan aset / belanja modal (trhpengadaan_modal)"
      sourceLabel="trhpengadaan_modal"
    />
  );
}

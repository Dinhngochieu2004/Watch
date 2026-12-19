import { useEffect, useState } from 'react';
import { Typography, Card, Skeleton, Pagination, Input, Select, Tag, Button, Empty, Breadcrumb, Alert } from 'antd';
import {
    CalendarOutlined,
    EyeOutlined,
    UserOutlined,
    SearchOutlined,
    HomeOutlined,
    BookOutlined,
} from '@ant-design/icons';
import { requestGetAllBlog } from '../../config/request';
import { Link } from 'react-router-dom';
import type { Blog } from '../../types/blog';

const { Title, Paragraph, Text } = Typography;
const { Search } = Input;
const { Option } = Select;
const URL_IMAGE = import.meta.env.VITE_URL_IMAGE_API;

function Blogs() {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [currentPage, setCCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('newest');
    const [filteredBlogs, setFilteredBlogs] = useState<Blog[]>([]);
    const blogsPerPage = 9;

    useEffect(() => {
        const fetchBlogs = async () => {
            try {
                setLoading(true);
                setError(false);
                const response = await requestGetAllBlog();
                // Thân phản hồi thiếu metadata thì giữ mảng rỗng, không để blogs.filter nổ.
                const list = response?.metadata ?? [];
                setBlogs(list);
                setFilteredBlogs(list);
            } catch (error) {
                console.error('Failed to fetch blogs:', error);
                setError(true);
            } finally {
                setLoading(false);
            }
        };
        fetchBlogs();
    }, []);

    // Filter and sort blogs
    useEffect(() => {
        let filtered = blogs.filter(
            (blog) =>
                blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                // TODO(ts): BUG-28 bug có sẵn — blog không có trường `description`, nên tìm kiếm chỉ khớp theo tiêu đề (chưa sửa trong đợt migrate)
                // @ts-expect-error
                (blog.description && blog.description.toLowerCase().includes(searchTerm.toLowerCase())),
        );

        // Sort blogs
        switch (sortBy) {
            case 'newest':
                // TODO(ts): JS tự chuyển Date sang số khi trừ; type TS không cho phép phép trừ giữa hai Date
                // @ts-expect-error
                filtered.sort((a, b) => new Date(b.createdAt || new Date()) - new Date(a.createdAt || new Date()));
                break;
            case 'oldest':
                // TODO(ts): JS tự chuyển Date sang số khi trừ; type TS không cho phép phép trừ giữa hai Date
                // @ts-expect-error
                filtered.sort((a, b) => new Date(a.createdAt || new Date()) - new Date(b.createdAt || new Date()));
                break;
            case 'title':
                filtered.sort((a, b) => a.title.localeCompare(b.title));
                break;
            default:
                break;
        }

        setFilteredBlogs(filtered);
        setCCurrentPage(1);
    }, [searchTerm, sortBy, blogs]);

    const formatDate = (dateString: string | Date) => {
        return new Date(dateString).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });
    };

    const BlogCard = ({ blog }: { blog: Blog }) => (
        <Card
            hoverable
            className="group overflow-hidden border-0 shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 h-full"
            styles={{ body: { padding: 0 } }}
        >
            <div className="relative overflow-hidden">
                <img
                    src={`${URL_IMAGE}${blog.image}`}
                    alt={blog.title}
                    className="w-full h-56 object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-4 left-4">
                    <Tag color="var(--color-accent)" className="text-xs font-medium">
                        Tin tức
                    </Tag>
                </div>
            </div>

            <div className="p-6 flex flex-col h-[calc(100%-14rem)]">
                <div className="flex items-center gap-4 mb-3 text-muted-foreground text-xs flex-wrap">
                    <div className="flex items-center gap-1">
                        <UserOutlined />
                        <span>Admin</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <CalendarOutlined />
                        <span>{formatDate(blog.createdAt || new Date())}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <EyeOutlined />
                        <span>{Math.floor(Math.random() * 1000) + 100} lượt xem</span>
                    </div>
                </div>

                <Title
                    level={5}
                    className="mb-3 line-clamp-2 group-hover:text-accent transition-colors duration-300 flex-grow-0"
                >
                    {blog.title}
                </Title>

                <Paragraph className="text-muted-foreground text-sm mb-4 line-clamp-3 flex-grow">
                    {/* TODO(ts): BUG-28 bug có sẵn — blog không có trường `description`, nên đoạn tóm tắt luôn lặp lại tiêu đề (chưa sửa trong đợt migrate) */}
                    {/* @ts-expect-error */}
                    {blog.description || blog.title}
                </Paragraph>
                <Link to={`/blogs/${blog._id}`}>
                    <Button
                        type="primary"
                        className="bg-accent border-0 hover:bg-accent-hover self-start mt-auto"
                    >
                        Đọc bài viết
                    </Button>
                </Link>
            </div>
        </Card>
    );

    // Get current blogs for pagination
    const indexOfLastBlog = currentPage * blogsPerPage;
    const indexOfFirstBlog = indexOfLastBlog - blogsPerPage;
    const currentBlogs = filteredBlogs.slice(indexOfFirstBlog, indexOfLastBlog);

    const handlePageChange = (page: number) => {
        setCCurrentPage(page);
        window.scrollTo({ top: 400, behavior: 'smooth' });
    };

    return (
        <div className="min-h-screen bg-background">
            <div className="pt-6">
                {/* Hero Section */}

                <div className="container mx-auto px-4 ">
                    {/* Breadcrumb */}
                    <Breadcrumb
                        className="mb-8"
                        items={[
                            {
                                title: (
                                    <>
                                        <HomeOutlined />
                                        <Link to="/" className="ml-1">
                                            Trang chủ
                                        </Link>
                                    </>
                                ),
                            },
                            {
                                title: (
                                    <>
                                        <BookOutlined />
                                        <span className="ml-1">Tin tức</span>
                                    </>
                                ),
                            },
                        ]}
                    />

                    <h1 className="section-title">Tin tức</h1>

                    {/* Filter and Search Section */}
                    <div className="bg-card border border-border rounded-lg shadow-sm p-6 mb-8">
                        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                            <div className="flex-1 max-w-[28rem]">
                                <Search
                                    placeholder="Tìm kiếm bài viết..."
                                    aria-label="Tìm kiếm bài viết"
                                    data-testid="blogs-search"
                                    allowClear
                                    size="large"
                                    prefix={<SearchOutlined />}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full"
                                />
                            </div>

                            <div className="flex items-center gap-4">
                                <Text className="text-muted-foreground whitespace-nowrap">Sắp xếp theo:</Text>
                                <Select
                                    value={sortBy}
                                    onChange={setSortBy}
                                    size="large"
                                    className="w-[150px]"
                                    aria-label="Sắp xếp bài viết"
                                    data-testid="blogs-sort"
                                >
                                    <Option value="newest">Mới nhất</Option>
                                    <Option value="oldest">Cũ nhất</Option>
                                    <Option value="title">Tên A-Z</Option>
                                </Select>
                            </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between">
                            <Text className="text-muted-foreground">
                                Tìm thấy <span className="font-semibold text-accent">{filteredBlogs.length}</span>{' '}
                                bài viết
                            </Text>
                            {searchTerm && (
                                <Tag closable onClose={() => setSearchTerm('')} color="var(--color-accent)">
                                    Tìm kiếm: "{searchTerm}"
                                </Tag>
                            )}
                        </div>
                    </div>

                    {/* Loading State */}
                    {loading && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[...Array(9)].map((_, index) => (
                                <Card key={index} className="overflow-hidden">
                                    <Skeleton.Image active className="!w-full !h-56" />
                                    <div className="p-6">
                                        <Skeleton active paragraph={{ rows: 3 }} />
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}

                    {/* Error State */}
                    {!loading && error && (
                        <Alert
                            type="error"
                            showIcon
                            className="mb-8"
                            message="Không thể tải danh sách bài viết."
                            action={
                                <Button type="link" data-testid="blogs-retry" onClick={() => window.location.reload()}>
                                    Tải lại
                                </Button>
                            }
                        />
                    )}

                    {/* Empty State */}
                    {!loading && !error && filteredBlogs.length === 0 && (
                        <div className="text-center py-20">
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description={
                                    searchTerm
                                        ? `Không tìm thấy bài viết nào với từ khóa "${searchTerm}"`
                                        : 'Chưa có bài viết nào'
                                }
                            >
                                {searchTerm && (
                                    <Button
                                        type="primary"
                                        onClick={() => setSearchTerm('')}
                                        data-testid="blogs-clear-filter"
                                    >
                                        Xóa bộ lọc
                                    </Button>
                                )}
                            </Empty>
                        </div>
                    )}

                    {/* Blogs Grid */}
                    {!loading && currentBlogs.length > 0 && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {currentBlogs.map((blog) => (
                                    <BlogCard key={blog._id} blog={blog} />
                                ))}
                            </div>

                            {/* Pagination */}
                            {filteredBlogs.length > blogsPerPage && (
                                <div className="flex justify-center mt-12">
                                    <Pagination
                                        current={currentPage}
                                        total={filteredBlogs.length}
                                        pageSize={blogsPerPage}
                                        onChange={handlePageChange}
                                        showSizeChanger={false}
                                        showQuickJumper
                                        showTotal={(total, range) => `${range[0]}-${range[1]} của ${total} bài viết`}
                                        className="custom-pagination"
                                    />
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Blogs;
